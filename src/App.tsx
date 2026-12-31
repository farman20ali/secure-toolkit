import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './layout/Layout'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { HomePage } from './pages/HomePage'
import { RuntimeBanner } from './components/RuntimeBanner'
import { getToolById, tools } from './tools/registry'
import { recordRecentTool } from './lib/toolPreferences'

const toolComponents: Record<string, LazyExoticComponent<ComponentType>> = {
  'smtp-tester': lazy(() => import('./tools/smtp-tester/SmtpTesterTool')),
  'json-explorer': lazy(() => import('./tools/json-explorer/JsonExplorerTool')),
  'qr-barcode': lazy(() => import('./tools/qr-barcode/QrBarcodeTool')),
  'secret-scanner': lazy(() => import('./tools/secrets/SecretScannerTool')),
  totp: lazy(() => import('./tools/totp/TotpTool')),
  'crypto-lab': lazy(() => import('./tools/cryptography/CryptoLabTool')),
  'password-analyzer': lazy(() => import('./tools/password-analyzer/PasswordAnalyzerTool')),
  'url-analyzer': lazy(() => import('./tools/web-security/UrlAnalyzerTool')),
  'file-security': lazy(() => import('./tools/file-security/FileSecurityTool')),
  'encoding-lab': lazy(() => import('./tools/encoding/EncodingLabTool')),
  password: lazy(() => import('./tools/password/PasswordTool')),
  uuid: lazy(() => import('./tools/uuid/UuidTool')),
  base64: lazy(() => import('./tools/base64/Base64Tool')),
  base32: lazy(() => import('./tools/base64/Base64Tool')),
  'code-beautify': lazy(() => import('./tools/code-beautify/CodeBeautifyTool')),
  'code-compare': lazy(() => import('./tools/code-compare/CodeCompareTool')),
  'hash-generator': lazy(() => import('./tools/hash-generator/HashGeneratorTool')),
  'jwt-decoder': lazy(() => import('./tools/jwt-decoder/JwtDecoderTool')),
  'url-codec': lazy(() => import('./tools/url-codec/UrlCodecTool')),
  'rsa-generator': lazy(() => import('./tools/rsa-generator/RsaGeneratorTool')),
  'cert-inspector': lazy(() => import('./tools/cert-inspector/CertTool')),
  passkey: lazy(() => import('./tools/passkey/PasskeyTool')),
  'math-evaluator': lazy(() => import('./tools/math-evaluator/MathEvaluatorTool')),
  calculators: lazy(() => import('./tools/calculators/CalculatorsTool')),
  'unit-converter': lazy(() => import('./tools/unit-converter/UnitConverterTool')),
  chronometer: lazy(() => import('./tools/chronometer/ChronometerTool')),
  'number-base': lazy(() => import('./tools/number-base/NumberBaseTool')),
  'text-transformer': lazy(() => import('./tools/text-transformer/TextTransformerTool')),
  'text-inspector': lazy(() => import('./tools/text-inspector/TextInspectorTool')),
  'web-reference': lazy(() => import('./tools/web-reference/WebReferenceTool')),
  'http-auth-meta': lazy(() => import('./tools/http-auth-meta/HttpAuthMetaTool')),
  'link-ua-decoder': lazy(() => import('./tools/link-ua-decoder/LinkUaDecoderTool')),
  'html-markdown': lazy(() => import('./tools/html-markdown/HtmlMarkdownTool')),
  'iban-phone': lazy(() => import('./tools/iban-phone/IbanPhoneTool')),
  'chmod-ports': lazy(() => import('./tools/chmod-ports/ChmodPortsTool')),
  'cron-list': lazy(() => import('./tools/cron-list/CronListTool')),
  'list-converter': lazy(() => import('./tools/list-converter/ListConverterTool')),
  'git-memo': lazy(() => import('./tools/git-memo/GitMemoTool')),
  'datetime-converter': lazy(() => import('./tools/datetime-converter/DateTimeConverterTool')),
  'color-converter': lazy(() => import('./tools/color-converter/ColorConverterTool')),
  'base64-file': lazy(() => import('./tools/base64-file/Base64FileTool')),
  'data-converter': lazy(() => import('./tools/data-converter/DataConverterTool')),
  'regex-tester': lazy(() => import('./tools/regex-tester/RegexTesterTool')),
  'docker-compose': lazy(() => import('./tools/docker-compose/DockerComposeTool')),
  'svg-studio': lazy(() => import('./tools/svg-studio/SvgStudioTool')),
  'ulid-bip39': lazy(() => import('./tools/ulid-bip39/UlidBip39Tool')),
  'pdf-inspector': lazy(() => import('./tools/pdf-inspector/PdfInspectorTool')),
  'network-suite': lazy(() => import('./tools/network-suite/NetworkSuiteTool')),
  'device-info': lazy(() => import('./tools/device-info/DeviceInfoTool')),
  'camera-recorder': lazy(() => import('./tools/camera-recorder/CameraRecorderTool')),
  'data-faker': lazy(() => import('./tools/data-faker/DataFakerTool')),
  'api-security': lazy(() => import('./tools/api-security/ApiSecurityTool')),
  'oauth-saml': lazy(() => import('./tools/oauth-saml/OauthSamlTool')),
  'jwk-ssh': lazy(() => import('./tools/jwk-ssh/JwkSshTool')),
  'har-exif': lazy(() => import('./tools/har-exif/HarExifTool')),
  'network-diagnostics': lazy(() => import('./tools/network-diagnostics/NetworkDiagnosticsTool')),
}

function routerBasename(): string | undefined {
  const trimmed = import.meta.env.BASE_URL.replace(/\/$/, '')
  return trimmed === '' ? undefined : trimmed
}

const DEFAULT_PAGE_TITLE = 'Secure Toolkit — Privacy-First Security & Developer Utilities'
const DEFAULT_META_DESCRIPTION =
  '50+ privacy-first security, cryptography, PKI, network, and developer utilities running locally in your browser or Tauri desktop app. Zero telemetry.'

function updateDocumentMetadata(title: string, description: string) {
  document.title = title
  const metaDesc = document.querySelector('meta[name="description"]')
  if (metaDesc) {
    metaDesc.setAttribute('content', description)
  }
}

function ToolLoadingFallback() {
  return (
    <div className="flex items-center justify-center py-20 text-sm text-slate-500 dark:text-zinc-400">
      Loading utility module…
    </div>
  )
}

function ToolRoute({ toolId }: { toolId: string }) {
  const tool = getToolById(toolId)

  useEffect(() => {
    if (tool && tool.status === 'live') {
      recordRecentTool(tool.id)
      updateDocumentMetadata(`${tool.title} — Secure Toolkit`, tool.description)
    }
  }, [tool])

  if (!tool) {
    return <Navigate to="/" replace />
  }
  if (tool.status === 'coming-soon') {
    return <ComingSoonPage title={tool.title} description={tool.description} />
  }
  const ToolComponent = toolComponents[toolId]
  if (!ToolComponent) {
    return <Navigate to="/" replace />
  }
  return (
    <div className="space-y-6">
      <RuntimeBanner runtime={tool.runtime} />
      <Suspense fallback={<ToolLoadingFallback />}>
        <ToolComponent />
      </Suspense>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.documentElement.scrollTop = 0
    if (pathname === '/') {
      updateDocumentMetadata(DEFAULT_PAGE_TITLE, DEFAULT_META_DESCRIPTION)
    } else if (pathname === '/tools/base32') {
      const base64Tool = getToolById('base64')
      if (base64Tool) {
        updateDocumentMetadata(`${base64Tool.title} — Secure Toolkit`, base64Tool.description)
      }
    }
  }, [pathname])
  return null
}

export default function App() {
  const Base64Tool = toolComponents.base64
  return (
    <BrowserRouter basename={routerBasename()}>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          {tools.map((tool) => (
            <Route key={tool.id} path={tool.path} element={<ToolRoute toolId={tool.id} />} />
          ))}
          <Route
            path="/tools/base32"
            element={
              <Suspense fallback={<ToolLoadingFallback />}>
                <Base64Tool />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
