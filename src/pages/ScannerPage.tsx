import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  AlertCircle,
  Barcode,
  Camera,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  ScanLine,
  ShieldCheck,
} from 'lucide-react'
import {
  Html5Qrcode,
  Html5QrcodeSupportedFormats,
  type Html5QrcodeResult,
} from 'html5-qrcode'
import JsBarcode from 'jsbarcode'
import { QRCodeSVG } from 'qrcode.react'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import './ScannerPage.css'

const scannerElementId = 'habesham-live-scanner'
const sampleBarcode = 'HABESHAM-TEST-2026'

const supportedFormats = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
]

type ScanResult = {
  text: string
  format: string
}

function renderBarcode(svg: SVGSVGElement, value: string) {
  JsBarcode(svg, value, {
    format: 'CODE128',
    lineColor: '#14213D',
    background: '#FFFFFF',
    width: 2,
    height: 66,
    displayValue: true,
    font: 'Arial',
    fontSize: 13,
    textMargin: 7,
    margin: 10,
  })
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Camera permission was denied. Allow camera access in your browser settings, then try again.'
  }

  if (error instanceof DOMException && error.name === 'NotFoundError') {
    return 'No camera was found. Connect a camera or use a phone with a rear camera.'
  }

  if (error instanceof Error && error.message) {
    return `${fallback} ${error.message}`
  }

  return fallback
}

function getSafeHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : null
  } catch {
    return null
  }
}

function ScannerPage() {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const scannerStartRef = useRef<Promise<null> | null>(null)
  const mountedRef = useRef(true)
  const scanHandledRef = useRef(false)
  const barcodeRef = useRef<SVGSVGElement | null>(null)

  const [isStarting, setIsStarting] = useState(false)
  const [isScanning, setIsScanning] = useState(false)
  const [scannerError, setScannerError] = useState('')
  const [scanResult, setScanResult] = useState<ScanResult | null>(null)
  const [profileUrl, setProfileUrl] = useState('')
  const [generatedProfileUrl, setGeneratedProfileUrl] = useState('')
  const [profileError, setProfileError] = useState('')
  const [barcodeValue, setBarcodeValue] = useState(sampleBarcode)
  const [barcodeError, setBarcodeError] = useState('')
  const [actionFeedback, setActionFeedback] = useState('')

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      const scanner = scannerRef.current

      if (!scanner) return

      const pendingStart = scannerStartRef.current

      void (async () => {
        if (pendingStart) {
          try {
            await pendingStart
          } catch (error) {
            console.error('Scanner startup ended during page cleanup.', error)
          }
        }

        try {
          if (scanner.isScanning) await scanner.stop()
        } catch (error) {
          console.error('Could not stop the camera during page cleanup.', error)
        }

        try {
          scanner.clear()
        } catch (error) {
          console.error('Could not clear the scanner during page cleanup.', error)
        }
      })()
    }
  }, [])

  useEffect(() => {
    if (barcodeRef.current) renderBarcode(barcodeRef.current, sampleBarcode)
  }, [])

  async function startScanner() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setScannerError(
        'Camera scanning requires a supported browser over HTTPS or localhost.',
      )
      return
    }

    setScannerError('')
    setScanResult(null)
    setActionFeedback('')
    setIsStarting(true)
    scanHandledRef.current = false

    const scanner = new Html5Qrcode(scannerElementId, {
      verbose: false,
      useBarCodeDetectorIfSupported: true,
      formatsToSupport: supportedFormats,
    })

    scannerRef.current = scanner

    const startPromise = scanner.start(
      { facingMode: 'environment' },
      {
        fps: 10,
        aspectRatio: 1,
        qrbox: (viewfinderWidth, viewfinderHeight) => {
          const size = Math.floor(
            Math.min(viewfinderWidth, viewfinderHeight, 300),
          )
          return { width: size, height: size }
        },
      },
      (decodedText: string, result: Html5QrcodeResult) => {
        if (scanHandledRef.current || !mountedRef.current) return

        scanHandledRef.current = true
        setScanResult({
          text: decodedText,
          format: result.result.format?.formatName ?? 'Detected code',
        })
        void stopScanner()
      },
      () => {
        // A missing decode in a camera frame is expected while the user is aiming.
      },
    )

    scannerStartRef.current = startPromise

    try {
      await startPromise

      if (!mountedRef.current) return

      setIsScanning(true)
    } catch (error) {
      if (mountedRef.current) {
        setScannerError(
          getErrorMessage(error, 'Could not start the camera scanner.'),
        )
      }

      try {
        if (scanner.isScanning) await scanner.stop()
        scanner.clear()
      } catch (cleanupError) {
        console.error('Could not clean up the failed camera session.', cleanupError)
      }

      if (scannerRef.current === scanner) scannerRef.current = null
    } finally {
      if (scannerStartRef.current === startPromise) {
        scannerStartRef.current = null
      }
      if (mountedRef.current) setIsStarting(false)
    }
  }

  async function stopScanner() {
    const scanner = scannerRef.current

    if (!scanner) {
      setIsScanning(false)
      return
    }

    try {
      if (scanner.isScanning) await scanner.stop()
      scanner.clear()
      if (scannerRef.current === scanner) scannerRef.current = null
      setIsScanning(false)
    } catch (error) {
      setScannerError(getErrorMessage(error, 'Could not stop the camera.'))
    }
  }

  function updateBarcode(value: string) {
    setBarcodeValue(value)

    const svg = barcodeRef.current
    const trimmedValue = value.trim()

    if (!svg) return

    if (!trimmedValue || !/^[\x20-\x7E]{1,48}$/.test(trimmedValue)) {
      svg.replaceChildren()
      setBarcodeError('Use 1–48 standard keyboard characters for this CODE 128 sample.')
      return
    }

    try {
      renderBarcode(svg, trimmedValue)
      setBarcodeError('')
    } catch (error) {
      svg.replaceChildren()
      setBarcodeError(
        error instanceof Error
          ? `Could not generate the barcode: ${error.message}`
          : 'Could not generate this barcode value.',
      )
    }
  }

  function generateProfileQr(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setProfileError('')
    setActionFeedback('')

    try {
      const url = new URL(profileUrl.trim())

      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        throw new Error('Use an HTTP or HTTPS link.')
      }

      setGeneratedProfileUrl(url.toString())
    } catch {
      setGeneratedProfileUrl('')
      setProfileError('Enter a complete public link beginning with https://')
    }
  }

  async function copyValue(value: string, label: string) {
    setActionFeedback('')

    if (!navigator.clipboard?.writeText) {
      setActionFeedback('Clipboard access is unavailable. Select and copy the value instead.')
      return
    }

    try {
      await navigator.clipboard.writeText(value)
      setActionFeedback(`${label} copied to clipboard.`)
    } catch {
      setActionFeedback(`Could not copy the ${label.toLowerCase()}. Select and copy it instead.`)
    }
  }

  const safeResultUrl = scanResult ? getSafeHttpUrl(scanResult.text) : null
  const isShopProductUrl = safeResultUrl
    ? new URL(safeResultUrl).origin === window.location.origin &&
      new URL(safeResultUrl).pathname.startsWith('/products/')
    : false

  return (
    <div className="scanner-page">
      <Navbar />

      <main className="scanner-main">
        <div className="scanner-container">
          <header className="scanner-heading">
            <span className="scanner-eyebrow">
              <ShieldCheck size={15} aria-hidden="true" />
              HABESHAM CONNECT
            </span>
            <h1>QR &amp; Barcode Scanner</h1>
            <p>
              Scan a code, share a profile or product link, or print a sample
              barcode to test.
            </p>
          </header>

          <div className="scanner-layout">
            <section className="scanner-card scanner-live-card" aria-labelledby="live-scanner-title">
              <div className="scanner-card-heading">
                <div>
                  <span className="scanner-section-kicker">LIVE SCANNER</span>
                  <h2 id="live-scanner-title">Scan a code</h2>
                </div>
                <span className="scanner-heading-icon">
                  <ScanLine size={21} aria-hidden="true" />
                </span>
              </div>

              <p className="scanner-card-copy">
                Point your camera at a QR code or supported barcode. The result
                appears here; links are never opened automatically.
              </p>

              <div className="scanner-camera-stage">
                <div
                  id={scannerElementId}
                  className="scanner-video-host"
                  aria-label="Live camera preview"
                />
                {!isScanning && !isStarting ? (
                  <div className="scanner-camera-placeholder">
                    <span className="scanner-camera-icon">
                      <Camera size={28} aria-hidden="true" />
                    </span>
                    <strong>Camera preview appears here</strong>
                    <span>Allow camera access when your browser asks.</span>
                  </div>
                ) : null}
                <div className="scanner-viewfinder" aria-hidden="true" />
              </div>

              <div className="scanner-camera-actions">
                <button
                  type="button"
                  className="scanner-button scanner-button-primary"
                  disabled={isStarting}
                  onClick={() => {
                    if (isScanning) {
                      void stopScanner()
                    } else {
                      void startScanner()
                    }
                  }}
                >
                  <Camera size={17} aria-hidden="true" />
                  {isStarting
                    ? 'Requesting camera…'
                    : isScanning
                      ? 'Stop camera'
                      : 'Start scanning'}
                </button>
                <span className="scanner-camera-status" aria-live="polite">
                  <span
                    className={`scanner-status-dot${isScanning ? ' is-active' : ''}`}
                  />
                  {isStarting
                    ? 'Waiting for permission'
                    : isScanning
                      ? 'Camera active'
                      : 'Camera paused'}
                </span>
              </div>

              {scannerError ? (
                <p className="scanner-feedback scanner-feedback-error" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  {scannerError}
                </p>
              ) : null}

              {scanResult ? (
                <div className="scanner-result" aria-live="polite">
                  <div className="scanner-result-heading">
                    <span className="scanner-result-success">
                      <Check size={15} aria-hidden="true" />
                      Code detected
                    </span>
                    <span className="scanner-result-format">{scanResult.format}</span>
                  </div>
                  <code className="scanner-result-value">{scanResult.text}</code>
                  <div className="scanner-result-actions">
                    <button
                      type="button"
                      className="scanner-button scanner-button-light"
                      onClick={() => void copyValue(scanResult.text, 'Scan result')}
                    >
                      <Copy size={15} aria-hidden="true" />
                      Copy result
                    </button>
                    {safeResultUrl ? (
                      <a
                        className="scanner-button scanner-button-light"
                        href={safeResultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <ExternalLink size={15} aria-hidden="true" />
                        {isShopProductUrl ? 'Open product in Shop' : 'Open link'}
                      </a>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </section>

            <div className="scanner-side-column">
              <section className="scanner-card scanner-profile-card" aria-labelledby="profile-qr-title">
                <div className="scanner-card-heading">
                  <div>
                    <span className="scanner-section-kicker">SHARE YOUR LINK</span>
                    <h2 id="profile-qr-title">My QR code</h2>
                  </div>
                  <span className="scanner-heading-icon scanner-heading-icon-gold">
                    <QrCode size={20} aria-hidden="true" />
                  </span>
                </div>

                <p className="scanner-card-copy">
                  Generate a shareable QR code for your public profile, business,
                  or shopping product link. Scanning a product QR opens that item
                  in the shopping website.
                </p>

                <form className="scanner-profile-form" onSubmit={generateProfileQr}>
                  <label htmlFor="scanner-profile-url">
                    Public profile, business, or product link
                  </label>
                  <div className="scanner-input-row">
                    <input
                      id="scanner-profile-url"
                      type="url"
                      required
                      value={profileUrl}
                      onChange={(event) => {
                        setProfileUrl(event.target.value)
                        setProfileError('')
                      }}
                      placeholder="https://example.com/your-profile"
                      autoComplete="url"
                    />
                    <button
                      type="submit"
                      className="scanner-button scanner-button-gold"
                    >
                      Generate
                    </button>
                  </div>
                </form>

                {profileError ? (
                  <p className="scanner-feedback scanner-feedback-error" role="alert">
                    <AlertCircle size={16} aria-hidden="true" />
                    {profileError}
                  </p>
                ) : null}

                <div className={`scanner-qr-preview${generatedProfileUrl ? ' has-code' : ''}`}>
                  {generatedProfileUrl ? (
                    <div className="scanner-qr-generated" role="img" aria-label="Generated profile QR code">
                      <QRCodeSVG
                        value={generatedProfileUrl}
                        size={176}
                        level="M"
                        bgColor="#FFFFFF"
                        fgColor="#14213D"
                      />
                    </div>
                  ) : (
                    <div className="scanner-qr-empty">
                      <QrCode size={42} aria-hidden="true" />
                      <span>Enter your public link to generate a QR code.</span>
                    </div>
                  )}
                </div>

                {generatedProfileUrl ? (
                  <button
                    type="button"
                    className="scanner-button scanner-button-light scanner-copy-link"
                    onClick={() => void copyValue(generatedProfileUrl, 'Profile link')}
                  >
                    <Copy size={15} aria-hidden="true" />
                    Copy profile link
                  </button>
                ) : (
                  <p className="scanner-note">
                    Profile accounts are not connected yet. Paste the public URL
                    you want this code to open.
                  </p>
                )}
              </section>

              <section className="scanner-card scanner-barcode-card" aria-labelledby="sample-barcode-title">
                <div className="scanner-card-heading">
                  <div>
                    <span className="scanner-section-kicker">PRINT &amp; TEST</span>
                    <h2 id="sample-barcode-title">Sample barcode</h2>
                  </div>
                  <span className="scanner-heading-icon scanner-heading-icon-green">
                    <Barcode size={21} aria-hidden="true" />
                  </span>
                </div>

                <label className="scanner-barcode-label" htmlFor="scanner-barcode-value">
                  Sample value
                </label>
                <input
                  id="scanner-barcode-value"
                  className="scanner-barcode-input"
                  value={barcodeValue}
                  maxLength={48}
                  onChange={(event) => updateBarcode(event.target.value)}
                />

                <div className="scanner-barcode-print">
                  <svg
                    ref={barcodeRef}
                    className="scanner-barcode-svg"
                    role="img"
                    aria-label={`CODE 128 barcode for ${barcodeValue}`}
                  />
                </div>

                {barcodeError ? (
                  <p className="scanner-feedback scanner-feedback-error" role="alert">
                    <AlertCircle size={16} aria-hidden="true" />
                    {barcodeError}
                  </p>
                ) : null}

                <button
                  type="button"
                  className="scanner-button scanner-button-primary scanner-print-button"
                  disabled={Boolean(barcodeError)}
                  onClick={() => window.print()}
                >
                  <Barcode size={16} aria-hidden="true" />
                  Print sample barcode
                </button>
              </section>
            </div>
          </div>

          <p className="scanner-privacy-note">
            <ShieldCheck size={15} aria-hidden="true" />
            Camera access is used only while scanning. Scanned content stays on
            this page unless you choose to copy or open it.
          </p>

          {actionFeedback ? (
            <p className="scanner-action-feedback" role="status" aria-live="polite">
              {actionFeedback}
            </p>
          ) : null}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default ScannerPage
