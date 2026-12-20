"use client"

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { useRouter } from "next/navigation"
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  ChevronDown,
  Copy,
  Download,
  Layers,
  Mail,
  Menu,
  Minus,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  Trash2,
  Truck,
  Upload,
  User,
  X,
} from "lucide-react"
import { useCart, type CartItem } from "@/contexts/CartContext"
import Checkout from "@/components/Checkout"
import UserAuthModal from "@/components/UserAuthModal"
import {
  ALL_PRODUCTS,
  COLORS,
  EMAIL,
  FAQ,
  MERCH,
  PANEL_TITLES,
  PHONE,
  PRODUCTS,
  SCENES,
  SIZES,
  asset,
  contrastInk,
  countSizes,
  findProduct,
  isColorName,
  price,
  sizeDetail,
  type BagItem,
  type ColorName,
  type PanelType,
  type PanelView,
  type Product,
} from "@/lib/storefront"

function Logo({ reverse = false }: { reverse?: boolean }) {
  return (
    <a className="logo" aria-label="Scorched Fabrics home" href="#top">
      <img
        className="logo-lockup"
        src={reverse ? "/assets/stacked-white.svg" : "/assets/stacked-espresso.svg"}
        width={862}
        height={558}
        alt="Scorched Fabrics"
      />
      <img
        className="logo-flame"
        src={reverse ? "/assets/flame-white.svg" : "/assets/flame-espresso.svg"}
        width={40}
        height={64}
        alt=""
      />
    </a>
  )
}

function Label({ children }: { children: ReactNode }) {
  return (
    <div className="label">
      <i />
      {children}
    </div>
  )
}

function Jump({
  children,
  click,
  kind = "",
  arrow = <ArrowUpRight />,
}: {
  children: ReactNode
  click: () => void
  kind?: string
  arrow?: ReactNode
}) {
  return (
    <button className={"btn " + kind} onClick={click}>
      {children}
      {arrow}
    </button>
  )
}

function loadImg(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = reject
    image.src = url
  })
}

let sprite: Promise<HTMLImageElement> | undefined
const blanks = new Map<string, HTMLCanvasElement>()

async function garment(id: number, color: ColorName) {
  const key = id + color
  const cached = blanks.get(key)
  if (cached) return cached
  const photo = await (sprite ??= loadImg(asset("blanks")))
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 640
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return canvas
  const ox = (id % 2) * 627
  const oy = id >= 2 ? 627 : 0
  ctx.drawImage(photo, ox, oy, 627, 627, 6, 7, 627, 627)
  const img = ctx.getImageData(0, 0, 640, 640)
  const data = img.data
  const target = COLORS[color]
    .slice(1)
    .match(/../g)!
    .map((value) => parseInt(value, 16))
  for (let i = 0; i < data.length; i += 4) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3
    data[i + 3] = Math.min(255, (data[i + 3] - 118) * 2.4)
    for (let j = 0; j < 3; j++) {
      data[i + j] =
        target[j] * Math.pow(light / 202, 1.95) +
        Math.max(0, light - 189) * 0.38 * (1 - target[j] / 255)
    }
  }
  ctx.putImageData(img, 0, 0)
  blanks.set(key, canvas)
  return canvas
}

function Mock({
  p,
  color = p.color,
  art,
  text = "",
  ink = "White",
  scale = 80,
  place = "Center",
  canvasRef,
}: {
  p: Product
  color?: ColorName
  art?: string | null
  text?: string
  ink?: ColorName
  scale?: number
  place?: "Center" | "Left chest"
  canvasRef?: RefObject<HTMLCanvasElement | null>
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    let off = false
    if (!p.photo && color) {
      ;(async () => {
        const shirt = await garment(p.id, color)
        const image = art ? await loadImg(art) : null
        await document.fonts.ready
        if (text) await document.fonts.load("52px Display")
        if (off || !ref.current) return
        const canvas = ref.current
        const ctx = canvas.getContext("2d")
        if (!ctx) return
        ctx.clearRect(0, 0, 640, 640)
        ctx.drawImage(shirt, 0, 0)
        let x = place === "Left chest" ? 393 : 320
        let y = [254, 293, 232, 232][p.id]
        const width = ((place === "Left chest" ? 94 : 229) * scale) / 100
        const height = p.id === 1 ? 148 : 228
        if (image) {
          const ratio = Math.min(
            width / image.width,
            ((place === "Left chest" ? 85 : height - (text ? 46 : 0)) * scale) /
              100 /
              image.height,
          )
          ctx.drawImage(
            image,
            x - (image.width * ratio) / 2,
            y - (image.height * ratio) / 2 - (text ? 22 : 0),
            image.width * ratio,
            image.height * ratio,
          )
          if (text) y += (image.height * ratio) / 2 + 5
        }
        if (text) {
          ctx.font = "52px Display, sans-serif"
          ctx.textAlign = "center"
          ctx.textBaseline = "middle"
          ctx.fillStyle = COLORS[ink]
          const size = Math.min(
            (54 * scale) / 100,
            (52 * width) / ctx.measureText(text.toUpperCase()).width,
          )
          ctx.font = size + "px Display, sans-serif"
          ctx.fillText(text.toUpperCase(), x, y, width)
        }
      })().catch(() => {})
    }
    return () => {
      off = true
    }
  }, [p, color, art, text, ink, scale, place])

  if (p.photo) {
    return (
      <img
        className={"existing " + (p.id >= 13 ? "cut" : "")}
        alt={p.name}
        src={p.photo}
        loading="lazy"
      />
    )
  }

  return (
    <canvas
      ref={(node) => {
        ref.current = node
        if (canvasRef) canvasRef.current = node
      }}
      width={640}
      height={640}
      role="img"
      aria-label={(color || "") + " " + p.name + " mockup"}
    />
  )
}

function Header({
  open,
  qty,
  onAccount,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
  qty: number
  onAccount: () => void
}) {
  const [scrolled, setScrolled] = useState(false)
  const [drop, setDrop] = useState(false)
  const head = useRef<HTMLElement>(null)

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    update()
    window.addEventListener("scroll", update, { passive: true })
    return () => window.removeEventListener("scroll", update)
  }, [])

  useEffect(() => {
    const hide = (event: Event) => {
      const target = event.target as Node | null
      if (
        ("key" in event && (event as KeyboardEvent).key === "Escape") ||
        !head.current?.contains(target) ||
        (target instanceof Element && target.closest?.(".tools,.logo"))
      ) {
        setDrop(false)
      }
    }
    document.addEventListener("pointerdown", hide)
    document.addEventListener("keydown", hide)
    document.addEventListener("focusin", hide)
    return () => {
      document.removeEventListener("pointerdown", hide)
      document.removeEventListener("keydown", hide)
      document.removeEventListener("focusin", hide)
    }
  }, [])

  return (
    <header ref={head} className={scrolled || drop ? "solid" : ""}>
      <div className="wrap bar">
        <Logo reverse />
        <nav>
          <button aria-expanded={drop} onClick={() => setDrop(!drop)}>
            Custom Apparel <ChevronDown size={15} />
          </button>
          <a href="#process" onClick={() => setDrop(false)}>
            Our Process
          </a>
          <a href="#merch" onClick={() => setDrop(false)}>
            Shop Merch
          </a>
        </nav>
        <div className="tools">
          <button aria-label="Search products" onClick={() => open("search")}>
            <Search />
          </button>
          <button aria-label="Account" onClick={onAccount}>
            <User />
          </button>
          <button
            className="bag"
            aria-label={"Bag, " + qty + " items"}
            onClick={() => open("bag")}
          >
            <ShoppingBag />
            <b>({qty})</b>
          </button>
          <Jump click={() => open("quote")} kind="dark">
            Get a Quote
          </Jump>
          <button
            aria-label="Open navigation"
            className="mobile"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
        </div>
      </div>
      {drop && (
        <div className="drop">
          <div className="wrap">
            {PRODUCTS.map((product) => (
              <button
                key={product.id}
                onClick={() => {
                  setDrop(false)
                  open("design", product)
                }}
              >
                <Mock p={product} />
                <span>
                  {product.name}
                  <small>From {price(product.price)}</small>
                </span>
              </button>
            ))}
            <a href="#apparel" onClick={() => setDrop(false)}>
              View all <ArrowDown size={17} />
            </a>
          </div>
        </div>
      )}
    </header>
  )
}

function Hero({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [slide, setSlide] = useState(0)
  const product = findProduct(SCENES[slide][1])!
  const start = useRef<{ clientX: number; clientY: number } | null>(null)
  const paging = useRef<HTMLDivElement>(null)
  const designScene = () =>
    open("design", product, { color: slide === 2 ? "White" : "Black" })

  function shift(delta: number) {
    setSlide((index) => (index + delta + SCENES.length) % SCENES.length)
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const id = window.setInterval(() => {
      const controls = paging.current
      const interacting =
        !!controls &&
        (controls.matches(":hover") || !!controls.querySelector(":focus-visible"))
      if (interacting || document.hidden || motion.matches) return
      setSlide((index) => (index + 1) % SCENES.length)
    }, 5500)
    return () => window.clearInterval(id)
  }, [slide])

  return (
    <section
      className="hero"
      aria-label="Custom print showcase"
      onTouchStart={(event) => {
        start.current = {
          clientX: event.touches[0].clientX,
          clientY: event.touches[0].clientY,
        }
      }}
      onTouchEnd={(event) => {
        if (!start.current) return
        const dx = event.changedTouches[0].clientX - start.current.clientX
        const dy = event.changedTouches[0].clientY - start.current.clientY
        if (Math.abs(dx) > 48 && Math.abs(dy) < Math.abs(dx)) {
          shift(dx < 0 ? 1 : -1)
        }
      }}
    >
      <div className="backdrop">
        {SCENES.map(([file, , desc], index) => (
          <img
            className={index === slide ? "active" : ""}
            key={file}
            alt={desc}
            aria-hidden={index !== slide}
            fetchPriority={index === 0 ? "high" : "low"}
            src={asset(file)}
          />
        ))}
      </div>
      <div className="wrap hero-in">
        <div className="intro">
          <Label>Custom apparel printing</Label>
          <h1>
            Your vision,
            <br />
            <em>in print.</em>
          </h1>
          <p>
            Premium tees, hoodies, and crewnecks printed to order, from a single
            piece to a full collection.
          </p>
          <div className="actions">
            <Jump kind="primary" click={designScene}>
              Start Designing
            </Jump>
            <a href="#apparel" className="btn outline">
              Explore Apparel <ArrowDown />
            </a>
          </div>
        </div>
        <div className="paging" ref={paging}>
          <button aria-label="Previous print" onClick={() => shift(-1)}>
            <ArrowLeft />
          </button>
          <button aria-label="Next print" onClick={() => shift(1)}>
            <ArrowRight />
          </button>
          <div className="numbers">
            <b>0{slide + 1}</b>
            <span>
              <i style={{ transform: "translateX(" + slide * 100 + "%)" }} />
            </span>
            03
          </div>
        </div>
        <button className="tag" onClick={designScene} aria-live="polite">
          <span>
            <small>Featured piece</small>
            {product.name}
          </span>
          <span className="round">
            <ArrowUpRight size={20} />
          </span>
        </button>
      </div>
    </section>
  )
}

function Band() {
  return (
    <div className="band">
      <div className="wrap">
        {(
          [
            [Shirt, "No minimums"],
            [Layers, "Full-color printing"],
            [Package, "Made to order"],
            [Truck, "Free shipping over $100"],
          ] as const
        ).map(([Icon, text]) => (
          <span key={text}>
            <Icon aria-hidden="true" />
            {text}
          </span>
        ))}
      </div>
    </div>
  )
}

function Card({
  p,
  open,
}: {
  p: Product
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [color, setColor] = useState<ColorName>(p.color || "Black")
  const show = () => open(p.photo ? "merch" : "design", p, { color })
  return (
    <article className="card">
      <button className="pic" aria-label={"View " + p.name} onClick={show}>
        <Mock p={p} color={color} />
        <span>
          <ArrowUpRight />
        </span>
      </button>
      <div className="row">
        <button onClick={show}>{p.name}</button>
        <small>
          {!p.photo ? "From " : ""}
          {price(p.price)}
        </small>
      </div>
      {p.photo ? (
        <div className="sub">{p.sub}</div>
      ) : (
        <div className="swatches">
          {[...new Set([p.color || "Black", "Black", "White", "Navy", "Brown", "Gray"])]
            .slice(0, 5)
            .map((swatch) => (
              <button
                key={swatch}
                title={swatch}
                aria-label={swatch + " " + p.name}
                aria-pressed={color === swatch}
                onClick={() => setColor(swatch as ColorName)}
                style={{ "--chip": COLORS[swatch as ColorName] } as CSSProperties}
              />
            ))}
          <button onClick={show}>+7 colors</button>
        </div>
      )}
    </article>
  )
}

function Catalog({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [filter, setFilter] = useState("All")
  return (
    <section className="wrap section" id="apparel">
      <div className="heading">
        <div>
          <Label>Custom apparel</Label>
          <h2>
            Choose your <em>canvas</em>
          </h2>
        </div>
        <div className="tabs">
          {["All", "T-Shirts", "Sweatshirts"].map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        {PRODUCTS.filter(
          (product) =>
            filter === "All" ||
            (filter === "T-Shirts" ? [0, 3] : [1, 2]).includes(product.id),
        ).map((product) => (
          <Card key={product.id} p={product} open={open} />
        ))}
      </div>
    </section>
  )
}

function Process({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [step, setStep] = useState(0)
  return (
    <section className="process" id="process">
      <div className="wrap duo">
        <img
          loading="lazy"
          src={asset("transfer")}
          alt="Lifting the carrier film from a gold phoenix print"
        />
        <div>
          <Label>How it works</Label>
          <h2>
            From file
            <br />
            to <em>fabric</em>
          </h2>
          {["Design your piece", "We press your artwork", "Delivered to you"].map(
            (title, index) => (
              <div key={title} className="fold">
                <button
                  aria-expanded={step === index}
                  onClick={() => setStep(index === step ? -1 : index)}
                >
                  <small>0{index + 1}</small>
                  {title}
                  {step === index ? <Minus /> : <Plus />}
                </button>
                {index === step && (
                  <p>
                    {
                      [
                        "Choose a garment and color. Upload your logo or type a message, then preview it and add the sizes you need.",
                        "Our direct-to-film (DTF) process prints your artwork onto film. Heat and pressure transfer the color to the garment, keeping fine lines and details crisp.",
                        "Include your destination and event date in the quote request. We’ll confirm the shipping cost and timing before you order.",
                      ][index]
                    }
                  </p>
                )}
              </div>
            ),
          )}
          <Jump click={() => open("design", PRODUCTS[0])} kind="primary">
            Start Designing
          </Jump>
        </div>
      </div>
    </section>
  )
}

function Shop({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [more, setMore] = useState(false)
  return (
    <section className="wrap section" id="merch">
      <div className="heading">
        <div>
          <Label>Ready to wear</Label>
          <h2>
            Official <em>merch</em>
          </h2>
        </div>
        <button className="under" onClick={() => setMore(!more)}>
          {more ? "Show fewer" : "View all merch"} {more ? <Minus /> : <Plus />}
        </button>
      </div>
      <div className="grid">
        {MERCH.slice(0, more ? 8 : 4).map((product) => (
          <Card key={product.id} p={product} open={open} />
        ))}
      </div>
    </section>
  )
}

function End({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  return (
    <>
      <section className="wrap section faq" id="faq">
        <div>
          <Label>FAQ</Label>
          <h2>
            Good to <em>know</em>
          </h2>
          <button className="under" onClick={() => open("contact")}>
            Contact the shop <ArrowUpRight />
          </button>
        </div>
        <div>
          {FAQ.map(([question, answer]) => (
            <details key={question}>
              <summary>
                {question}
                <Plus />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <footer>
        <div className="wrap">
          <div className="foot-top">
            <h2>
              Let’s start <em>printing.</em>
            </h2>
            <Jump click={() => open("quote")} kind="primary">
              Get a Quote
            </Jump>
          </div>
          <div className="foot-grid">
            <a className="logo" href="#top" aria-label="Scorched Fabrics home">
              <img
                width={40}
                height={64}
                alt="Scorched Fabrics"
                src="/assets/flame-white.svg"
              />
            </a>
            <div>
              <h3>Explore</h3>
              <a href="#apparel">Custom apparel</a>
              <a href="#process">How it works</a>
              <a href="#merch">Official merch</a>
              <a href="#faq">FAQ</a>
            </div>
            <div>
              <h3>Get in touch</h3>
              <a href="tel:+18048406245">{PHONE}</a>
              <a href={"mailto:" + EMAIL}>{EMAIL}</a>
              <a
                href="https://www.instagram.com/scorched_fabrics/"
                target="_blank"
                rel="noreferrer"
              >
                <Camera size={16} />
                Instagram
              </a>
            </div>
            <div>
              <h3>Shop hours · Eastern</h3>
              <span>Mon – Fri &nbsp; 9am – 8pm</span>
              <span>Weekends &nbsp; 9am – 5pm</span>
            </div>
          </div>
          <div className="base">
            © {new Date().getFullYear()} Scorched Fabrics{" "}
            <a href="#top">
              Back to top <ArrowUp size={16} />
            </a>
          </div>
        </div>
      </footer>
    </>
  )
}

function Designer({
  view,
  save,
}: {
  view: PanelView
  save: (item: Omit<BagItem, "key"> & { key?: number }) => void
}) {
  const initial = view.product || PRODUCTS[0]
  const [product, setProduct] = useState(initial)
  const [design, setDesign] = useState({
    text: "",
    color: (view.options?.color || initial.color || "Black") as ColorName,
    ink: contrastInk((view.options?.color || initial.color || "Black") as ColorName),
    place: "Center" as const,
    scale: 80,
    art: null as string | null,
    file: "",
    sizes: { M: 1 } as Partial<Record<(typeof SIZES)[number], number>>,
    ...view.options,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const canvas = useRef<HTMLCanvasElement | null>(null)

  function change(patch: Partial<typeof design>) {
    setDesign((prev) => ({
      ...prev,
      ...patch,
      ...(patch.color && (!prev.text || prev.ink === patch.color)
        ? { ink: contrastInk(patch.color) }
        : {}),
    }))
    setError("")
  }

  const qty = countSizes(design.sizes)

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ""
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 10485760
    ) {
      setError("Choose a PNG, JPEG or WebP up to 10 MB.")
      return
    }
    setBusy(true)
    const url = URL.createObjectURL(file)
    try {
      const image = await loadImg(url)
      const factor = Math.min(1, 960 / Math.max(image.width, image.height))
      const preview = document.createElement("canvas")
      preview.width = Math.max(1, Math.round(image.width * factor))
      preview.height = Math.max(1, Math.round(image.height * factor))
      preview.getContext("2d")?.drawImage(image, 0, 0, preview.width, preview.height)
      change({ art: preview.toDataURL("image/webp", 0.92), file: file.name })
    } catch {
      setError("This image couldn't be opened. Try another file.")
    } finally {
      URL.revokeObjectURL(url)
      setBusy(false)
    }
  }

  function download() {
    if (!canvas.current) return
    const link = document.createElement("a")
    link.href = canvas.current.toDataURL("image/png")
    link.download = "Scorched-" + product.name + ".png"
    link.click()
  }

  return (
    <div className="designer">
      <div className="proof">
        <div>
          <Mock
            p={product}
            color={design.color}
            art={design.art}
            text={design.text}
            ink={design.ink}
            scale={design.scale}
            place={design.place}
            canvasRef={canvas}
          />
        </div>
        {!product.photo && (
          <button className="under" disabled={busy} onClick={download}>
            Save mockup <Download />
          </button>
        )}
      </div>
      <div className="editor">
        <div className="row">
          <strong>{product.name}</strong>
          <b>{price(product.price)}</b>
        </div>
        <p className="help">
          {product.sub} ·{" "}
          {product.photo
            ? "Availability confirmed by email"
            : "Estimated price per piece"}
        </p>
        {!product.photo && (
          <>
            <label>
              Garment
              <select
                value={product.id}
                onChange={(event) => {
                  const next = findProduct(+event.target.value)
                  if (next) setProduct(next)
                }}
              >
                {PRODUCTS.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <h4>
              Color <span>{design.color}</span>
            </h4>
            <div className="colors">
              {(Object.keys(COLORS) as ColorName[]).map((color) => (
                <button
                  key={color}
                  aria-pressed={design.color === color}
                  onClick={() => change({ color })}
                  aria-label={color}
                  title={color}
                  style={{ "--chip": COLORS[color] } as CSSProperties}
                />
              ))}
            </div>
            <h4>Front artwork</h4>
            {design.art ? (
              <div className="row file">
                <span>{design.file}</span>
                <button
                  aria-label="Remove artwork"
                  onClick={() => change({ file: "", art: null })}
                >
                  <Trash2 />
                </button>
              </div>
            ) : (
              <label className="upload">
                <Upload size={18} />
                {busy ? "Loading…" : "Upload artwork"}
                <input
                  disabled={busy}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={upload}
                />
              </label>
            )}
            <p className="help">
              PNG, JPEG or WebP up to 10 MB. Preview stays on your device.
            </p>
            <label>
              Add text
              <input
                placeholder="Your text or team name"
                value={design.text}
                maxLength={38}
                onChange={(event) => change({ text: event.target.value })}
              />
            </label>
            {(design.text || design.art) && (
              <div className="adjust">
                {design.text && (
                  <label>
                    Text color
                    <select
                      value={design.ink}
                      onChange={(event) => {
                        if (isColorName(event.target.value)) {
                          change({ ink: event.target.value })
                        }
                      }}
                    >
                      {(Object.keys(COLORS) as ColorName[]).map((color) => (
                        <option key={color}>{color}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Placement
                  <select
                    value={design.place}
                    onChange={(event) =>
                      change({
                        place: event.target.value as "Center" | "Left chest",
                      })
                    }
                  >
                    <option>Center</option>
                    <option>Left chest</option>
                  </select>
                </label>
                <label>
                  Print size · {design.scale}%
                  <input
                    type="range"
                    min={30}
                    max={100}
                    value={design.scale}
                    onChange={(event) => change({ scale: +event.target.value })}
                  />
                </label>
              </div>
            )}
          </>
        )}
        <h4>
          Quantity by size <span>{qty} total</span>
        </h4>
        <div className="sizes">
          {SIZES.map((size) => (
            <label key={size}>
              {size}
              <input
                aria-label={size + " quantity"}
                type="number"
                min={0}
                max={9999}
                value={design.sizes[size] || ""}
                placeholder="0"
                onChange={(event) =>
                  change({
                    sizes: {
                      ...design.sizes,
                      [size]: Math.min(
                        9999,
                        Math.max(0, parseInt(event.target.value) || 0),
                      ),
                    },
                  })
                }
              />
            </label>
          ))}
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          className="btn primary wide"
          disabled={busy || !qty}
          onClick={() => {
            if (!product.photo && !design.text.trim() && !design.art) {
              setError("Add text or upload artwork to preview your print.")
              return
            }
            save({ ...design, id: product.id })
          }}
        >
          {design.key ? "Update bag" : "Add to bag"} · {price(qty * product.price)}{" "}
          <ShoppingBag />
        </button>
        <p className="help">
          Request a quote before ordering. No payment is taken here.
        </p>
      </div>
    </div>
  )
}

function Item({
  p,
  onClick,
  order,
}: {
  p: Product
  onClick: () => void
  order?: BagItem
}) {
  return (
    <button className="item" onClick={onClick}>
      <span className="mini">
        <Mock
          p={p}
          color={order?.color}
          art={order?.art}
          text={order?.text}
          ink={order?.ink}
          scale={order?.scale}
          place={order?.place}
        />
      </span>
      <span>
        {p.name}
        <small>
          {order
            ? [order.color, sizeDetail(order.sizes)].filter(Boolean).join(" · ")
            : p.sub}
        </small>
        {order?.text && <small>{order.text}</small>}
      </span>
      <span>{price(p.price * (order ? countSizes(order.sizes) : 1))}</span>
    </button>
  )
}

function SearchBox({
  open,
}: {
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [term, setTerm] = useState("")
  const results = ALL_PRODUCTS.filter((product) =>
    (
      product.name +
      " " +
      product.sub +
      " " +
      (product.id === 2
        ? "sweatshirts"
        : product.id === 1
          ? "hoodies sweatshirts"
          : /tee|shirt/i.test(product.name + product.sub)
            ? "tees t-shirts"
            : "")
    )
      .toLowerCase()
      .replace(/[- ]/g, "")
      .includes(term.toLowerCase().replace(/[- ]/g, "")),
  )
  return (
    <>
      <label className="search">
        <Search />
        <input
          type="search"
          placeholder="Search tees, hoodies and more"
          aria-label="Search catalog"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
      </label>
      <h4 aria-live="polite">
        {term ? results.length + " results" : "All products"}
      </h4>
      {!results.length && (
        <p>
          Try “tee” or “hoodie” or{" "}
          <button className="under" onClick={() => setTerm("")}>
            clear search
          </button>
          .
        </p>
      )}
      {results.map((product) => (
        <Item
          p={product}
          key={product.id}
          onClick={() => open(product.photo ? "merch" : "design", product)}
        />
      ))}
    </>
  )
}

function Bag({
  bag,
  update,
  open,
  onCheckout,
}: {
  bag: BagItem[]
  update: (next: BagItem[]) => void
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
  onCheckout: () => void
}) {
  return bag.length ? (
    <>
      {bag.map((order) => {
        const product = findProduct(order.id)
        if (!product) return null
        return (
          <div className="line" key={order.key}>
            <Item
              p={product}
              order={order}
              onClick={() =>
                open(order.id < 10 ? "design" : "merch", product, order)
              }
            />
            <div className="row">
              <button
                onClick={() =>
                  open(order.id < 10 ? "design" : "merch", product, order)
                }
              >
                Edit
              </button>
              <button onClick={() => update(bag.filter((item) => item.key !== order.key))}>
                Remove
              </button>
            </div>
          </div>
        )
      })}
      <div className="row sum">
        Estimated subtotal{" "}
        <b>
          {price(
            bag.reduce((total, order) => {
              const product = findProduct(order.id)
              return total + (product ? product.price * countSizes(order.sizes) : 0)
            }, 0),
          )}
        </b>
      </div>
      <p className="help">
        The shop will confirm availability, shipping and final pricing by email.
      </p>
      <Jump kind="primary wide" click={() => open("quote")}>
        Request a Quote
      </Jump>
      <button className="btn wide checkout" onClick={onCheckout}>
        Checkout <ArrowRight />
      </button>
      <button className="more" onClick={() => open("design", PRODUCTS[0])}>
        Design another piece <Plus size={16} />
      </button>
    </>
  ) : (
    <div className="empty">
      <ShoppingBag size={40} />
      <h3>Your bag is empty</h3>
      <p>Start with a blank, then add your artwork or a few words.</p>
      <Jump kind="primary" click={() => open("design", PRODUCTS[0])}>
        Start Designing
      </Jump>
    </div>
  )
}

function Quote({
  bag,
  open,
}: {
  bag: BagItem[]
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const items = bag
    .map((order) => {
      const product = findProduct(order.id)
      return [
        product?.name,
        order.color,
        sizeDetail(order.sizes),
        order.text && "Text “" + order.text + "” in " + order.ink,
        order.file && "Artwork file " + order.file,
        order.place && order.id < 10 && order.place + " print, " + order.scale + "%",
      ]
        .filter(Boolean)
        .join(" · ")
    })
    .join("\n")
  const custom = bag.some((order) => order.file)

  useEffect(() => {
    document.querySelector("dialog.quote")?.scrollTo(0, 0)
  }, [draft !== null])

  async function copyDraft() {
    if (!draft) return
    try {
      await navigator.clipboard.writeText(draft)
      setCopied(true)
    } catch {
      const field = document.querySelector<HTMLTextAreaElement>(".draft")
      field?.select()
    }
  }

  if (draft !== null) {
    return (
      <>
        <p>
          Review your request, then send it to{" "}
          <a href={"mailto:" + EMAIL}>{EMAIL}</a> from your email app.
        </p>
        <textarea
          aria-label="Quote email"
          className="draft"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value)
            setCopied(false)
          }}
        />
        {custom && (
          <p>
            <strong>Attach your original artwork</strong> to the email before
            sending. Files are kept on this device.
          </p>
        )}
        <a
          className="btn primary wide"
          href={
            "mailto:" +
            EMAIL +
            "?subject=Custom%20apparel%20quote&body=" +
            encodeURIComponent(draft)
          }
        >
          Open email app <Mail />
        </a>
        <button className="more" onClick={copyDraft}>
          {copied ? "Copied" : "Copy request"} <Copy size={16} />
        </button>
      </>
    )
  }

  return (
    <form
      onSubmit={(event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        setDraft(
          [
            "Hi Scorched Fabrics,",
            "Please send me a quote for the following.",
            items,
            form.get("message"),
            "Shipping to " + form.get("zip"),
            form.get("date") && "Needed by " + form.get("date"),
            form.get("name"),
            form.get("email"),
          ]
            .filter(Boolean)
            .join("\n\n"),
        )
      }}
    >
      <p>
        Tell us about your project. You’ll review the request before sending it
        by email.
      </p>
      {!!items && (
        <button type="button" className="summary" onClick={() => open("bag")}>
          <ShoppingBag />
          {bag.length} bag {bag.length === 1 ? "item" : "items"} included{" "}
          <Pencil size={16} />
        </button>
      )}
      <label>
        Your name
        <input required name="name" maxLength={70} autoComplete="name" />
      </label>
      <label>
        Email address
        <input
          required
          name="email"
          type="email"
          maxLength={150}
          autoComplete="email"
        />
      </label>
      <div className="adjust">
        <label>
          City or postal code
          <input required name="zip" maxLength={100} />
        </label>
        <label>
          Needed by (optional)
          <input type="date" name="date" />
        </label>
      </div>
      <label>
        Project details{items ? " (optional)" : ""}
        <textarea
          name="message"
          required={!items}
          maxLength={800}
          placeholder="What are you printing? Include quantities, colors and placement."
        />
      </label>
      <button className="btn primary wide">
        Review request <ArrowRight />
      </button>
    </form>
  )
}

function Panel({
  view,
  open,
  bag,
  update,
  close,
  warn,
  onCheckout,
  onAccount,
}: {
  view: PanelView
  open: (type: PanelType, product?: Product, options?: Partial<BagItem>) => void
  bag: BagItem[]
  update: (next: BagItem[]) => void
  close: () => void
  warn: boolean
  onCheckout: () => void
  onAccount: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const type = view.type

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    const dialog = ref.current
    dialog?.showModal()
    dialog?.querySelector<HTMLInputElement>("input[type=search]")?.focus()
    return () => {
      dialog?.close()
      opener?.focus?.({ preventScroll: true })
    }
  }, [])

  function save(design: Omit<BagItem, "key"> & { key?: number }) {
    update(
      design.key
        ? bag.map((item) => (item.key === design.key ? (design as BagItem) : item))
        : [...bag, { ...design, key: Date.now() }],
    )
    open("bag")
  }

  return (
    <dialog
      ref={ref}
      className={"panel " + type}
      onCancel={close}
      aria-labelledby="panel-title"
      onClick={(event) => {
        if (event.target === ref.current && ref.current) {
          const box = ref.current.getBoundingClientRect()
          if (
            event.clientX < box.left ||
            event.clientY < box.top ||
            event.clientY > box.bottom ||
            event.clientX > box.right
          ) {
            close()
          }
        }
      }}
    >
      <div className="inner">
        <div className="row panel-head">
          <h2 id="panel-title">{PANEL_TITLES[type]}</h2>
          <button className="circle" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {["design", "merch"].includes(type) ? (
          <Designer view={view} save={save} />
        ) : (
          <div className="body">
            {type === "search" && <SearchBox open={open} />}
            {warn && type === "bag" && (
              <p className="storage" role="alert">
                Storage unavailable. Your bag will be lost when you refresh.
              </p>
            )}
            {type === "bag" && (
              <Bag bag={bag} update={update} open={open} onCheckout={onCheckout} />
            )}
            {type === "quote" && <Quote bag={bag} open={open} />}
            {type === "contact" && (
              <>
                <p>Talk to Scorched Fabrics about a garment, design or order.</p>
                <h4>Contact</h4>
                <a className="more" href={"mailto:" + EMAIL}>
                  <Mail />
                  {EMAIL}
                </a>
                <a className="more" href="tel:+18048406245">
                  <Phone />
                  {PHONE}
                </a>
                <h4>Eastern time</h4>
                <p>
                  Mon – Fri · 9am – 8pm
                  <br />
                  Weekends · 9am – 5pm
                </p>
                <Jump kind="primary wide" click={() => open("quote")}>
                  Get a Quote
                </Jump>
              </>
            )}
            {type === "menu" && (
              <>
                {(
                  [
                    ["apparel", "Custom Apparel"],
                    ["process", "Our Process"],
                    ["merch", "Shop Merch"],
                    ["faq", "FAQ"],
                  ] as const
                ).map(([id, name]) => (
                  <a key={id} href={"#" + id} onClick={close}>
                    {name}
                    <ArrowDown />
                  </a>
                ))}
                <button onClick={() => open("search")}>
                  Search <Search />
                </button>
                <button onClick={onAccount}>
                  Account <User />
                </button>
                <button onClick={() => open("contact")}>
                  Contact <Mail />
                </button>
                <Jump kind="primary wide" click={() => open("quote")}>
                  Get a Quote
                </Jump>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}

function bagToCart(bag: BagItem[]): CartItem[] {
  const items: CartItem[] = []
  bag.forEach((order) => {
    const product = findProduct(order.id)
    if (!product) return
    Object.entries(order.sizes).forEach(([size, qty]) => {
      if (!qty) return
      items.push({
        id: order.id * 1000 + items.length,
        image: product.photo || "/assets/blanks.webp",
        title: product.name,
        description: [order.color, order.text, order.place]
          .filter(Boolean)
          .join(" · "),
        price: product.price,
        quantity: qty,
        size,
        color: order.color,
        graphic: order.art || order.text || undefined,
        orderType: product.photo ? "merch" : "custom",
      })
    })
  })
  return items
}

export default function Storefront() {
  const router = useRouter()
  const { replaceCart } = useCart()
  const [view, setView] = useState<PanelView | null>(null)
  const [bag, setBag] = useState<BagItem[]>([])
  const [warn, setWarn] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [authOpen, setAuthOpen] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)

  function open(
    type: PanelType,
    product?: Product,
    options?: Partial<BagItem>,
  ) {
    setView({ type, product, options })
  }

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("sf-bag") || "[]")
      if (
        Array.isArray(stored) &&
        stored.every((item) => findProduct(item.id) && item.sizes)
      ) {
        setBag(stored)
      }
    } catch {}

    fetch("/api/auth/users/session")
      .then((response) => response.json())
      .then((data) => setAuthenticated(Boolean(data.authenticated)))
      .catch(() => setAuthenticated(false))
  }, [])

  function update(next: BagItem[]) {
    setBag(next)
    try {
      localStorage.setItem("sf-bag", JSON.stringify(next))
      setWarn(false)
    } catch {
      try {
        localStorage.removeItem("sf-bag")
      } catch {}
      setWarn(true)
    }
  }

  function startCheckout() {
    replaceCart(bagToCart(bag))
    setView(null)
    setCheckoutOpen(true)
  }

  function openAccount() {
    setView(null)
    if (authenticated) router.push("/account")
    else setAuthOpen(true)
  }

  return (
    <>
    <div id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header
        open={open}
        qty={bag.reduce((total, item) => total + countSizes(item.sizes), 0)}
        onAccount={openAccount}
      />
      <main id="main">
        <Hero open={open} />
        <Band />
        <Catalog open={open} />
        <Process open={open} />
        <Shop open={open} />
      </main>
      <End open={open} />
      {view && (
        <Panel
          key={view.type}
          view={view}
          open={open}
          bag={bag}
          update={update}
          warn={warn}
          close={() => setView(null)}
          onCheckout={startCheckout}
          onAccount={openAccount}
        />
      )}
      {warn && (
        <div role="alert">
          Storage unavailable. Your bag is available until you refresh.
        </div>
      )}
    </div>
    <>
      {checkoutOpen && (
        <Checkout
          onBack={() => setCheckoutOpen(false)}
          onClose={() => setCheckoutOpen(false)}
        />
      )}
      <UserAuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => {
          setAuthenticated(true)
          router.push("/account")
        }}
      />
    </>
    </>
  )
}
