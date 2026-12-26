use lettre::message::header::ContentType;
use lettre::transport::smtp::authentication::Credentials;
use lettre::{Message, SmtpTransport, Transport};
use serde::{Deserialize, Serialize};
use std::net::{SocketAddr, TcpStream, ToSocketAddrs};
use std::time::{Duration, Instant};

#[derive(Serialize)]
struct DnsLookupResponse {
    hostname: String,
    addresses: Vec<String>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct PortCheckResponse {
    host: String,
    port: u16,
    open: bool,
    latency_ms: u128,
    error: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SmtpSendPayload {
    host: String,
    port: u16,
    security: String,
    user: String,
    pass: String,
    from: String,
    to: Vec<String>,
    cc: Option<Vec<String>>,
    bcc: Option<Vec<String>>,
    subject: String,
    body: String,
    is_html: bool,
}

#[derive(Serialize)]
struct SmtpSendResponse {
    success: bool,
    message: String,
}

#[tauri::command]
fn dns_lookup(hostname: String) -> Result<DnsLookupResponse, String> {
    let target = format!("{}:0", hostname.trim());
    let addrs = target
        .to_socket_addrs()
        .map_err(|e| format!("DNS resolution failed: {}", e))?;
    let mut unique: Vec<String> = Vec::new();
    for addr in addrs {
        let ip = addr.ip().to_string();
        if !unique.contains(&ip) {
            unique.push(ip);
        }
    }
    Ok(DnsLookupResponse {
        hostname,
        addresses: unique,
    })
}

#[tauri::command]
fn check_tcp_port(host: String, port: u16) -> Result<PortCheckResponse, String> {
    let target = format!("{}:{}", host.trim(), port);
    let addrs: Vec<SocketAddr> = target
        .to_socket_addrs()
        .map_err(|e| format!("Address resolution failed: {}", e))?
        .collect();
    let addr = addrs
        .first()
        .ok_or_else(|| "No resolved socket address".to_string())?;

    let start = Instant::now();
    match TcpStream::connect_timeout(addr, Duration::from_secs(4)) {
        Ok(_) => Ok(PortCheckResponse {
            host,
            port,
            open: true,
            latency_ms: start.elapsed().as_millis(),
            error: None,
        }),
        Err(e) => Ok(PortCheckResponse {
            host,
            port,
            open: false,
            latency_ms: start.elapsed().as_millis(),
            error: Some(e.to_string()),
        }),
    }
}

#[tauri::command]
fn send_smtp_native(payload: SmtpSendPayload) -> Result<SmtpSendResponse, String> {
    let mut builder = Message::builder()
        .from(
            payload
                .from
                .parse()
                .map_err(|e| format!("Invalid From address: {}", e))?,
        )
        .subject(payload.subject);

    for recipient in &payload.to {
        builder = builder.to(
            recipient
                .parse()
                .map_err(|e| format!("Invalid To address '{}': {}", recipient, e))?,
        );
    }

    if let Some(cc_list) = &payload.cc {
        for cc in cc_list {
            let trimmed = cc.trim();
            if !trimmed.is_empty() {
                builder = builder.cc(
                    trimmed
                        .parse()
                        .map_err(|e| format!("Invalid CC address '{}': {}", trimmed, e))?,
                );
            }
        }
    }

    if let Some(bcc_list) = &payload.bcc {
        for bcc in bcc_list {
            let trimmed = bcc.trim();
            if !trimmed.is_empty() {
                builder = builder.bcc(
                    trimmed
                        .parse()
                        .map_err(|e| format!("Invalid BCC address '{}': {}", trimmed, e))?,
                );
            }
        }
    }

    let content_type = if payload.is_html {
        ContentType::TEXT_HTML
    } else {
        ContentType::TEXT_PLAIN
    };

    let email = builder
        .header(content_type)
        .body(payload.body)
        .map_err(|e| format!("Failed to build email: {}", e))?;

    let creds = Credentials::new(payload.user, payload.pass);
    let transport_builder = match payload.security.as_str() {
        "tls" => SmtpTransport::relay(&payload.host)
            .map_err(|e| format!("TLS relay error: {}", e))?
            .port(payload.port),
        "starttls" => SmtpTransport::starttls_relay(&payload.host)
            .map_err(|e| format!("STARTTLS relay error: {}", e))?
            .port(payload.port),
        _ => SmtpTransport::builder_dangerous(&payload.host).port(payload.port),
    };

    let mailer = transport_builder
        .credentials(creds)
        .timeout(Some(Duration::from_secs(15)))
        .build();

    let response = mailer
        .send(&email)
        .map_err(|e| format!("SMTP delivery failed: {}", e))?;

    Ok(SmtpSendResponse {
        success: true,
        message: format!("Dispatched via native Tauri SMTP ({:?})", response.code()),
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            dns_lookup,
            check_tcp_port,
            send_smtp_native
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
