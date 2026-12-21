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
  FONTS,
  MERCH,
  PANEL_TITLES,
  PHONE,
  PRODUCTS,
  SCENES,
  SIZES,
  TEXT_LAYOUTS,
  asset,
  contrastInk,
  countSizes,
  findProduct,
  price,
  sizeDetail,
  type ArtBox,
  type BagItem,
  type ColorName,
  type FontName,
  type PanelType,
  type PanelView,
  type Place,
  type Product,
  type Side,
  type TextLayout,
} from "@/lib/storefront"

const MOCK = 640
const MOCK_PX = 1920
const PRINT: Record<number, { x: number; y: number }> = {
  0: { x: 331, y: 254 },
  1: { x: 310, y: 293 },
  2: { x: 323, y: 232 },
  3: { x: 310, y: 232 },
}
const BACK: Record<number, { x: number; y: number }> = {
  0: { x: 331, y: 240 },
  1: { x: 305, y: 268 },
  2: { x: 323, y: 230 },
  3: { x: 310, y: 224 },
}

function hasFront(place: Place) {
  return place !== "Back"
}

function hasBack(place: Place) {
  return place === "Back" || place === "Front and back"
}

function printPoint(id: number, place: Place, side: Side = "Front") {
  if (side === "Back") return BACK[id] || { x: 320, y: 250 }
  const base = PRINT[id] || { x: 320, y: 232 }
  return place === "Left chest" ? { x: base.x + 72, y: base.y - 16 } : base
}

function printWidth(place: Place, side: Side, scale: number) {
  const chest = side === "Front" && place === "Left chest"
  return ((chest ? 94 : 229) * scale) / 100
}

function textReserve(text: string, layout: TextLayout = "Straight") {
  if (!text) return 0
  if (layout === "Stacked") return 92
  if (layout === "Arc") return 68
  if (layout === "Round") return 28
  return 46
}

function fitArt(
  image: { width: number; height: number },
  id: number,
  place: Place,
  scale: number,
  text: string,
  side: Side = "Front",
  layout: TextLayout = "Straight",
): ArtBox {
  const { x, y } = printPoint(id, place, side)
  const chest = side === "Front" && place === "Left chest"
  const reserve = textReserve(text, layout)
  const maxW = ((chest ? 94 : 229) * scale) / 100
  const maxH =
    ((chest ? 85 : (id === 1 ? 148 : 228) - reserve) * scale) / 100
  const ratio = Math.min(maxW / image.width, maxH / image.height)
  const w = image.width * ratio
  const h = image.height * ratio
  return {
    x: x - w / 2,
    y: y - h / 2 - (reserve ? reserve / 2 : 0),
    w,
    h,
  }
}

function fontSpec(font: FontName, size: number) {
  const face = FONTS[font] || FONTS.Block
  return face.weight + " " + size + "px " + face.family + ", sans-serif"
}

function printLabel(text: string, font: FontName) {
  const value = text.trim()
  return (FONTS[font] || FONTS.Block).upper ? value.toUpperCase() : value
}

async function loadPrintFont(font: FontName) {
  const face = FONTS[font] || FONTS.Block
  await document.fonts.load(face.weight + " 52px " + face.family)
}

function curvedGlyphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  layout: "Arc" | "Round",
) {
  const chars = [...text]
  const glyphs: { ch: string; x: number; y: number; rotate: number }[] = []
  if (!chars.length || radius <= 0) return glyphs
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  if (layout === "Round") {
    const topCount = Math.ceil(chars.length / 2)
    const top = chars.slice(0, topCount)
    const bottom = chars.slice(topCount)
    const gap = Math.max(1.4, radius * 0.028)
    const placeArc = (slice: string[], mid: number, flip: boolean) => {
      if (!slice.length) return
      const sliceWidths = slice.map((ch) => ctx.measureText(ch).width)
      const total =
        sliceWidths.reduce((sum, width) => sum + width, 0) +
        gap * Math.max(0, slice.length - 1)
      let angle = flip
        ? mid + total / radius / 2
        : mid - total / radius / 2
      slice.forEach((ch, i) => {
        const width = sliceWidths[i]
        const at = flip
          ? angle - width / 2 / radius
          : angle + width / 2 / radius
        glyphs.push({
          ch,
          x: cx + Math.cos(at) * radius,
          y: cy + Math.sin(at) * radius,
          rotate: at + Math.PI / 2 + (flip ? Math.PI : 0),
        })
        angle += (flip ? -1 : 1) * ((width + gap) / radius)
      })
    }
    placeArc(top, -Math.PI / 2, false)
    placeArc(bottom, Math.PI / 2, true)
    return glyphs
  }
  const gap = Math.max(1.2, radius * 0.018)
  const total =
    widths.reduce((sum, width) => sum + width, 0) + gap * (chars.length - 1)
  let angle = -Math.PI / 2 - total / radius / 2
  chars.forEach((ch, i) => {
    const width = widths[i]
    const mid = angle + width / 2 / radius
    glyphs.push({
      ch,
      x: cx + Math.cos(mid) * radius,
      y: cy + Math.sin(mid) * radius,
      rotate: mid + Math.PI / 2,
    })
    angle += (width + gap) / radius
  })
  return glyphs
}

function drawCurved(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  layout: "Arc" | "Round",
) {
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  curvedGlyphs(ctx, text, cx, cy, radius, layout).forEach((glyph) => {
    ctx.save()
    ctx.translate(glyph.x, glyph.y)
    ctx.rotate(glyph.rotate)
    ctx.fillText(glyph.ch, 0, 0)
    ctx.restore()
  })
}

function drawPrintText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number,
  scale: number,
  ink: ColorName,
  font: FontName,
  layout: TextLayout,
  aroundArt = false,
) {
  const label = printLabel(text, font)
  if (!label) return
  ctx.fillStyle = COLORS[ink]
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (layout === "Stacked") {
    const lines = label.includes(" ") ? label.split(/\s+/) : [...label]
    let size = (54 * scale) / 100
    const maxH = Math.max(128, width * 1.28)
    while (size > 11) {
      ctx.font = fontSpec(font, size)
      const lineH = size * 1.04
      const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
      if (widest <= width && lineH * lines.length <= maxH) break
      size -= 1
    }
    ctx.font = fontSpec(font, size)
    const lineH = size * 1.04
    const top = y - ((lines.length - 1) * lineH) / 2
    lines.forEach((line, i) => ctx.fillText(line, x, top + i * lineH, width))
    return
  }
  if (layout === "Arc" || layout === "Round") {
    let size = (layout === "Round" ? (aroundArt ? 28 : 44) : 42) * (scale / 100)
    const radius =
      layout === "Round"
        ? aroundArt
          ? Math.max(52, width * 0.46)
          : Math.max(34, width * 0.2)
        : Math.max(52, width * 0.58)
    while (size > 10) {
      ctx.font = fontSpec(font, size)
      const needed = ctx.measureText(label).width
      const room = layout === "Round" ? radius * Math.PI * 1.55 : radius * Math.PI * 0.92
      if (needed <= room) break
      size -= 1
    }
    ctx.font = fontSpec(font, size)
    drawCurved(
      ctx,
      label,
      x,
      layout === "Arc" ? y + radius * 0.72 : y,
      radius,
      layout,
    )
    return
  }
  ctx.font = fontSpec(font, 52)
  const size = Math.min(
    (54 * scale) / 100,
    (52 * width) / Math.max(1, ctx.measureText(label).width),
  )
  ctx.font = fontSpec(font, size)
  ctx.fillText(label, x, y, width)
}

let measureCanvas: HTMLCanvasElement | null = null

function measureCtx() {
  if (typeof document === "undefined") return null
  if (!measureCanvas) measureCanvas = document.createElement("canvas")
  return measureCanvas.getContext("2d")
}

function defaultTextOrigin(
  id: number,
  place: Place,
  side: Side,
  layout: TextLayout,
  artBox: ArtBox | null,
) {
  const point = printPoint(id, place, side)
  let x = point.x
  let y = point.y
  if (artBox) {
    x = artBox.x + artBox.w / 2
    if (layout !== "Round") {
      y = artBox.y + artBox.h + (layout === "Stacked" ? 28 : 18)
    } else {
      y = artBox.y + artBox.h / 2
    }
  } else if (side === "Back" && layout === "Stacked" && id === 1) {
    y += 22
  }
  return { x, y }
}

function textInkBounds(
  ctx: CanvasRenderingContext2D,
  text: string,
  font: FontName,
  layout: TextLayout,
  width: number,
  scale: number,
  aroundArt: boolean,
) {
  const label = printLabel(text, font)
  if (!label) return { left: 0, top: 0, right: 0, bottom: 0 }
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  if (layout === "Stacked") {
    const lines = label.includes(" ") ? label.split(/\s+/) : [...label]
    let size = (54 * scale) / 100
    const maxH = Math.max(128, width * 1.28)
    while (size > 11) {
      ctx.font = fontSpec(font, size)
      const lineH = size * 1.04
      const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
      if (widest <= width && lineH * lines.length <= maxH) break
      size -= 1
    }
    ctx.font = fontSpec(font, size)
    const lineH = size * 1.04
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width))
    const height = lineH * lines.length
    return {
      left: -widest / 2,
      top: -height / 2,
      right: widest / 2,
      bottom: height / 2,
    }
  }
  if (layout === "Arc" || layout === "Round") {
    let size = (layout === "Round" ? (aroundArt ? 28 : 44) : 42) * (scale / 100)
    const radius =
      layout === "Round"
        ? aroundArt
          ? Math.max(52, width * 0.46)
          : Math.max(34, width * 0.2)
        : Math.max(52, width * 0.58)
    while (size > 10) {
      ctx.font = fontSpec(font, size)
      const needed = ctx.measureText(label).width
      const room = layout === "Round" ? radius * Math.PI * 1.55 : radius * Math.PI * 0.92
      if (needed <= room) break
      size -= 1
    }
    ctx.font = fontSpec(font, size)
    const glyphs = curvedGlyphs(
      ctx,
      label,
      0,
      layout === "Arc" ? radius * 0.72 : 0,
      radius,
      layout,
    )
    const pad = size * 0.62
    return glyphs.reduce(
      (box, glyph) => ({
        left: Math.min(box.left, glyph.x - pad),
        top: Math.min(box.top, glyph.y - pad),
        right: Math.max(box.right, glyph.x + pad),
        bottom: Math.max(box.bottom, glyph.y + pad),
      }),
      { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
    )
  }
  ctx.font = fontSpec(font, 52)
  const size = Math.min(
    (54 * scale) / 100,
    (52 * width) / Math.max(1, ctx.measureText(label).width),
  )
  ctx.font = fontSpec(font, size)
  const ink = Math.min(width, ctx.measureText(label).width)
  return {
    left: -ink / 2,
    top: -size * 0.62,
    right: ink / 2,
    bottom: size * 0.62,
  }
}

function boxFromBounds(
  origin: { x: number; y: number },
  bounds: { left: number; top: number; right: number; bottom: number },
  pad = 10,
): ArtBox {
  return {
    x: origin.x + bounds.left - pad,
    y: origin.y + bounds.top - pad,
    w: Math.max(28, bounds.right - bounds.left + pad * 2),
    h: Math.max(28, bounds.bottom - bounds.top + pad * 2),
  }
}

function originFromBox(
  box: ArtBox,
  bounds: { left: number; top: number; right: number; bottom: number },
) {
  const inkW = bounds.right - bounds.left
  const inkH = bounds.bottom - bounds.top
  return {
    x: box.x + (box.w - inkW) / 2 - bounds.left,
    y: box.y + (box.h - inkH) / 2 - bounds.top,
  }
}

function fitText(
  text: string,
  font: FontName,
  layout: TextLayout,
  id: number,
  place: Place,
  scale: number,
  side: Side = "Front",
  artBox: ArtBox | null = null,
): ArtBox | null {
  const ctx = measureCtx()
  const label = printLabel(text, font)
  if (!ctx || !label) return null
  const width = printWidth(place, side, scale)
  const aroundArt = Boolean(artBox)
  const textWidth =
    layout === "Round" && artBox
      ? Math.max(width, Math.max(artBox.w, artBox.h) + 42)
      : width
  const bounds = textInkBounds(ctx, text, font, layout, textWidth, scale, aroundArt)
  return boxFromBounds(
    defaultTextOrigin(id, place, side, layout, artBox),
    bounds,
  )
}

function placeTextBox(box: ArtBox, fitted: ArtBox): ArtBox {
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  return {
    ...fitted,
    x: cx - fitted.w / 2,
    y: cy - fitted.h / 2,
  }
}

function refitTextBox(
  box: ArtBox | null | undefined,
  text: string,
  font: FontName,
  layout: TextLayout,
  id: number,
  place: Place,
  scale: number,
  side: Side,
  artBox: ArtBox | null,
) {
  if (!box || !text.trim()) return box ?? null
  const fitted = fitText(text, font, layout, id, place, scale, side, artBox)
  return fitted ? placeTextBox(box, fitted) : box
}

function scaleBox(box: ArtBox, from: number, to: number): ArtBox {
  const factor = from ? to / from : 1
  const cx = box.x + box.w / 2
  const cy = box.y + box.h / 2
  const w = box.w * factor
  const h = box.h * factor
  return { x: cx - w / 2, y: cy - h / 2, w, h }
}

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
let backSprite: Promise<HTMLImageElement> | undefined
const blanks = new Map<string, HTMLCanvasElement>()

async function garment(id: number, color: ColorName, side: Side = "Front") {
  const key = id + color + side
  const cached = blanks.get(key)
  if (cached) return cached
  const photo = await (side === "Back"
    ? (backSprite ??= loadImg(asset("blanks-back")))
    : (sprite ??= loadImg(asset("blanks"))))
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = MOCK_PX
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return canvas
  const cell = photo.naturalWidth / 2
  const ox = (id % 2) * cell
  const oy = id >= 2 ? cell : 0
  const scale = MOCK_PX / MOCK
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = "high"
  ctx.drawImage(photo, ox, oy, cell, cell, 6 * scale, 7 * scale, 627 * scale, 627 * scale)
  const img = ctx.getImageData(0, 0, MOCK_PX, MOCK_PX)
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
  side = "Front",
  artBox,
  textBox,
  font = "Block",
  layout = "Straight",
  canvasRef,
}: {
  p: Product
  color?: ColorName
  art?: string | null
  text?: string
  ink?: ColorName
  scale?: number
  place?: Place
  side?: Side
  artBox?: ArtBox | null
  textBox?: ArtBox | null
  font?: FontName
  layout?: TextLayout
  canvasRef?: RefObject<HTMLCanvasElement | null>
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    let off = false
    if (!p.photo && color) {
      ;(async () => {
        const shirt = await garment(p.id, color, side)
        const image = art ? await loadImg(art) : null
        await document.fonts.ready
        if (text) await loadPrintFont(font)
        if (off || !ref.current) return
        const canvas = ref.current
        const ctx = canvas.getContext("2d")
        if (!ctx) return
        const zoom = canvas.width / MOCK
        ctx.setTransform(zoom, 0, 0, zoom, 0, 0)
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = "high"
        ctx.clearRect(0, 0, MOCK, MOCK)
        ctx.drawImage(shirt, 0, 0, MOCK, MOCK)
        const width = printWidth(place, side, scale)
        const showPrint = side === "Back" ? hasBack(place) : hasFront(place)
        const box =
          image && showPrint && artBox
            ? artBox
            : image && showPrint
              ? fitArt(image, p.id, place, scale, text, side, layout)
              : null
        if (image && box) {
          ctx.drawImage(image, box.x, box.y, box.w, box.h)
        }
        if (text && showPrint) {
          const textWidth =
            layout === "Round" && box
              ? Math.max(width, Math.max(box.w, box.h) + 42)
              : width
          const origin = textBox
            ? originFromBox(
                textBox,
                textInkBounds(
                  ctx,
                  text,
                  font,
                  layout,
                  textWidth,
                  scale,
                  Boolean(box),
                ),
              )
            : defaultTextOrigin(p.id, place, side, layout, box)
          drawPrintText(
            ctx,
            text,
            origin.x,
            origin.y,
            textWidth,
            scale,
            ink,
            font,
            layout,
            Boolean(box),
          )
        }
      })().catch(() => {})
    }
    return () => {
      off = true
    }
  }, [p, color, art, text, ink, scale, place, side, artBox, textBox, font, layout])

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
      width={MOCK_PX}
      height={MOCK_PX}
      role="img"
      aria-label={(color || "") + " " + p.name + " " + side.toLowerCase() + " mockup"}
    />
  )
}

type PrintTarget = "art" | "text"

function ArtStage({
  boxes,
  selected,
  onChange,
  onSelect,
  onDeselect,
}: {
  boxes: { id: PrintTarget; box: ArtBox; label: string }[]
  selected: PrintTarget | null
  onChange: (id: PrintTarget, box: ArtBox) => void
  onSelect: (id: PrintTarget) => void
  onDeselect: () => void
}) {
  const stage = useRef<HTMLDivElement | null>(null)
  const drag = useRef<{
    id: PrintTarget
    mode: "move" | "nw" | "ne" | "sw" | "se"
    start: ArtBox
    x: number
    y: number
  } | null>(null)

  function local(event: React.PointerEvent) {
    const rect = stage.current!.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * MOCK,
      y: ((event.clientY - rect.top) / rect.height) * MOCK,
    }
  }

  function clamp(next: ArtBox): ArtBox {
    const w = Math.max(28, next.w)
    const h = Math.max(28, next.h)
    return {
      x: Math.min(MOCK - 16, Math.max(16 - w, next.x)),
      y: Math.min(MOCK - 16, Math.max(16 - h, next.y)),
      w,
      h,
    }
  }

  function begin(
    event: React.PointerEvent,
    id: PrintTarget,
    box: ArtBox,
    mode: "move" | "nw" | "ne" | "sw" | "se",
  ) {
    event.preventDefault()
    event.stopPropagation()
    onSelect(id)
    const point = local(event)
    drag.current = { id, mode, start: box, x: point.x, y: point.y }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {}
  }

  function move(event: React.PointerEvent) {
    if (!drag.current) return
    const point = local(event)
    const dx = point.x - drag.current.x
    const dy = point.y - drag.current.y
    const start = drag.current.start
    if (drag.current.mode === "move") {
      onChange(
        drag.current.id,
        clamp({ ...start, x: start.x + dx, y: start.y + dy }),
      )
      return
    }
    let { x, y, w, h } = start
    if (drag.current.mode.includes("e")) w = start.w + dx
    if (drag.current.mode.includes("s")) h = start.h + dy
    if (drag.current.mode.includes("w")) {
      w = start.w - dx
      x = start.x + dx
    }
    if (drag.current.mode.includes("n")) {
      h = start.h - dy
      y = start.y + dy
    }
    if (w < 28) {
      if (drag.current.mode.includes("w")) x = start.x + start.w - 28
      w = 28
    }
    if (h < 28) {
      if (drag.current.mode.includes("n")) y = start.y + start.h - 28
      h = 28
    }
    onChange(drag.current.id, clamp({ x, y, w, h }))
  }

  function end() {
    drag.current = null
  }

  return (
    <div
      className="art-stage"
      ref={stage}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onDeselect()
      }}
    >
      {boxes.map(({ id, box, label }) => (
        <div
          key={id}
          className={"art-box" + (selected === id ? "" : " idle")}
          aria-label={"Move " + label}
          style={{
            left: (box.x / MOCK) * 100 + "%",
            top: (box.y / MOCK) * 100 + "%",
            width: (box.w / MOCK) * 100 + "%",
            height: (box.h / MOCK) * 100 + "%",
          }}
          onPointerDown={(event) => begin(event, id, box, "move")}
        >
          {selected === id &&
            (["nw", "ne", "sw", "se"] as const).map((corner) => (
              <button
                key={corner}
                type="button"
                className={"art-handle " + corner}
                aria-label={"Resize " + label + " from the " + corner + " corner"}
                onPointerDown={(event) => begin(event, id, box, corner)}
              />
            ))}
        </div>
      ))}
    </div>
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
    place: "Center" as Place,
    font: "Block" as FontName,
    layout: "Straight" as TextLayout,
    scale: 80,
    art: null as string | null,
    file: "",
    artBox: null as ArtBox | null,
    backBox: null as ArtBox | null,
    textBox: null as ArtBox | null,
    backTextBox: null as ArtBox | null,
    side: (view.options?.place === "Back" ? "Back" : "Front") as Side,
    artNat: null as { width: number; height: number } | null,
    sizes: { M: 1 } as Partial<Record<(typeof SIZES)[number], number>>,
    ...view.options,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [selected, setSelected] = useState<PrintTarget | null>(
    view.options?.art ? "art" : view.options?.text ? "text" : null,
  )
  const [fontTick, setFontTick] = useState(0)
  const canvas = useRef<HTMLCanvasElement | null>(null)
  const currentBox = design.side === "Back" ? design.backBox : design.artBox
  const currentTextBox =
    design.side === "Back" ? design.backTextBox : design.textBox
  const liveArtBox =
    design.art && currentBox
      ? currentBox
      : design.art && design.artNat
        ? fitArt(
            design.artNat,
            product.id,
            design.place,
            design.scale,
            design.text,
            design.side,
            design.layout,
          )
        : null
  const liveTextBox =
    fontTick >= 0 &&
    design.text.trim() &&
    (design.side === "Back" ? hasBack(design.place) : hasFront(design.place))
      ? currentTextBox ||
        fitText(
          design.text,
          design.font || "Block",
          design.layout || "Straight",
          product.id,
          design.place,
          design.scale,
          design.side,
          liveArtBox,
        )
      : null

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

  useEffect(() => {
    let off = false
    loadPrintFont(design.font || "Block").then(() => {
      if (!off) setFontTick((tick) => tick + 1)
    })
    return () => {
      off = true
    }
  }, [design.font])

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
      const factor = Math.min(1, 2048 / Math.max(image.width, image.height))
      const preview = document.createElement("canvas")
      preview.width = Math.max(1, Math.round(image.width * factor))
      preview.height = Math.max(1, Math.round(image.height * factor))
      const previewCtx = preview.getContext("2d")
      if (previewCtx) {
        previewCtx.imageSmoothingEnabled = true
        previewCtx.imageSmoothingQuality = "high"
        previewCtx.drawImage(image, 0, 0, preview.width, preview.height)
      }
      const artNat = { width: preview.width, height: preview.height }
      const side = design.side
      const place: Place =
        side === "Back"
          ? hasFront(design.place)
            ? "Front and back"
            : "Back"
          : hasBack(design.place)
            ? "Front and back"
            : design.place === "Left chest"
              ? "Left chest"
              : "Center"
      const box = fitArt(
        artNat,
        product.id,
        place,
        design.scale,
        design.text,
        side,
        design.layout,
      )
      change({
        art: preview.toDataURL("image/webp", 0.95),
        file: file.name,
        artNat,
        place,
        side,
        artBox: side === "Front" ? box : design.artBox,
        backBox: side === "Back" ? box : design.backBox,
      })
      setSelected("art")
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
      <div
        className="proof"
        onPointerDown={(event) => {
          if (!(event.target as HTMLElement).closest(".art-box, .side-toggle")) {
            setSelected(null)
          }
        }}
      >
        <div className="proof-frame">
          <div className="mock-stage">
            <Mock
              p={product}
              color={design.color}
              art={design.art}
              text={design.text}
              ink={design.ink}
              scale={design.scale}
              place={design.place}
              side={design.side}
              artBox={currentBox}
              textBox={currentTextBox}
              font={design.font || "Block"}
              layout={design.layout || "Straight"}
              canvasRef={canvas}
            />
            {(liveArtBox || liveTextBox) && (
              <ArtStage
                boxes={[
                  ...(liveArtBox
                    ? [{ id: "art" as const, box: liveArtBox, label: "artwork" }]
                    : []),
                  ...(liveTextBox
                    ? [{ id: "text" as const, box: liveTextBox, label: "text" }]
                    : []),
                ]}
                selected={selected}
                onSelect={setSelected}
                onDeselect={() => setSelected(null)}
                onChange={(id, box) => {
                  if (id === "art") {
                    const scale = Math.round(
                      Math.min(
                        160,
                        Math.max(
                          20,
                          (box.w /
                            (design.side === "Front" && design.place === "Left chest"
                              ? 94
                              : 229)) *
                            100,
                        ),
                      ),
                    )
                    change({
                      ...(design.side === "Back" ? { backBox: box } : { artBox: box }),
                      scale,
                      textBox: design.textBox
                        ? scaleBox(design.textBox, design.scale, scale)
                        : design.textBox,
                      backTextBox: design.backTextBox
                        ? scaleBox(design.backTextBox, design.scale, scale)
                        : design.backTextBox,
                    })
                    return
                  }
                  const resized =
                    !liveTextBox ||
                    Math.abs(box.w - liveTextBox.w) > 0.5 ||
                    Math.abs(box.h - liveTextBox.h) > 0.5
                  if (!resized) {
                    change(
                      design.side === "Back" ? { backTextBox: box } : { textBox: box },
                    )
                    return
                  }
                  const scale = Math.round(
                    Math.min(
                      160,
                      Math.max(
                        20,
                        design.scale * (box.w / Math.max(1, liveTextBox?.w || box.w)),
                      ),
                    ),
                  )
                  const fitted = fitText(
                    design.text,
                    design.font || "Block",
                    design.layout || "Straight",
                    product.id,
                    design.place,
                    scale,
                    design.side,
                    liveArtBox,
                  )
                  const next = fitted ? placeTextBox(box, fitted) : box
                  change({
                    scale,
                    ...(design.side === "Back"
                      ? { backTextBox: next }
                      : { textBox: next }),
                    artBox: design.artBox
                      ? scaleBox(design.artBox, design.scale, scale)
                      : design.artBox,
                    backBox: design.backBox
                      ? scaleBox(design.backBox, design.scale, scale)
                      : design.backBox,
                    textBox:
                      design.side === "Back" && design.textBox
                        ? scaleBox(design.textBox, design.scale, scale)
                        : design.side === "Front"
                          ? next
                          : design.textBox,
                    backTextBox:
                      design.side === "Front" && design.backTextBox
                        ? scaleBox(design.backTextBox, design.scale, scale)
                        : design.side === "Back"
                          ? next
                          : design.backTextBox,
                  })
                }}
              />
            )}
          </div>
        </div>
        {!product.photo && (
          <div className="side-toggle" role="group" aria-label="Garment side">
            {(["Front", "Back"] as const).map((side) => (
              <button
                key={side}
                type="button"
                aria-pressed={design.side === side}
                onClick={() => {
                  setSelected(null)
                  if (side === "Back" && design.artNat && !design.backBox) {
                    change({
                      side,
                      place: hasFront(design.place) ? "Front and back" : "Back",
                      backBox: fitArt(
                        design.artNat,
                        product.id,
                        "Back",
                        design.scale,
                        design.text,
                        "Back",
                        design.layout,
                      ),
                    })
                    return
                  }
                  if (side === "Front" && design.artNat && !design.artBox) {
                    change({
                      side,
                      place: hasBack(design.place) ? "Front and back" : "Center",
                      artBox: fitArt(
                        design.artNat,
                        product.id,
                        "Center",
                        design.scale,
                        design.text,
                        "Front",
                        design.layout,
                      ),
                    })
                    return
                  }
                  change({ side })
                }}
              >
                {side}
              </button>
            ))}
          </div>
        )}
        {!product.photo && (
          <button className="under" disabled={busy} onClick={download}>
            Save mockup <Download />
          </button>
        )}
        {(design.art || design.text.trim()) && (
          <p className="help art-help">
            {selected === "art"
              ? "Drag the graphic to move it. Pull a corner to resize. Click outside to hide the adjuster."
              : selected === "text"
                ? "Drag the text to move it. Pull a corner to resize. Click outside to hide the adjuster."
                : design.art && design.text.trim()
                  ? "Click the graphic or text to adjust it."
                  : design.art
                    ? "Click the graphic to adjust it."
                    : "Click the text to adjust it."}
          </p>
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
                  if (!next) return
                  setProduct(next)
                  change({
                    textBox: null,
                    backTextBox: null,
                    ...(design.artNat
                      ? {
                          artBox: hasFront(design.place)
                            ? fitArt(
                                design.artNat,
                                next.id,
                                design.place,
                                design.scale,
                                design.text,
                                "Front",
                                design.layout,
                              )
                            : design.artBox,
                          backBox: hasBack(design.place)
                            ? fitArt(
                                design.artNat,
                                next.id,
                                design.place,
                                design.scale,
                                design.text,
                                "Back",
                                design.layout,
                              )
                            : design.backBox,
                        }
                      : {}),
                  })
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
            <h4>Artwork</h4>
            {design.art ? (
              <div className="row file">
                <span>{design.file}</span>
                <button
                  aria-label="Remove artwork"
                  onClick={() =>
                    change({
                      file: "",
                      art: null,
                      artBox: null,
                      backBox: null,
                      artNat: null,
                    })
                  }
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
                onChange={(event) => {
                  const text = event.target.value
                  change({
                    text,
                    textBox: refitTextBox(
                      design.textBox,
                      text,
                      design.font || "Block",
                      design.layout || "Straight",
                      product.id,
                      design.place,
                      design.scale,
                      "Front",
                      design.artBox,
                    ),
                    backTextBox: refitTextBox(
                      design.backTextBox,
                      text,
                      design.font || "Block",
                      design.layout || "Straight",
                      product.id,
                      design.place,
                      design.scale,
                      "Back",
                      design.backBox,
                    ),
                  })
                  if (text.trim() && !design.text.trim() && !design.art) {
                    setSelected("text")
                  }
                  if (!text.trim() && selected === "text") {
                    setSelected(design.art ? "art" : null)
                  }
                }}
              />
            </label>
            <h4>
              Font <span>{design.font}</span>
            </h4>
            <div className="fonts" role="group" aria-label="Font">
              {(Object.keys(FONTS) as FontName[]).map((font) => (
                <button
                  key={font}
                  type="button"
                  aria-pressed={design.font === font}
                  onClick={() =>
                    change({
                      font,
                      textBox: refitTextBox(
                        design.textBox,
                        design.text,
                        font,
                        design.layout || "Straight",
                        product.id,
                        design.place,
                        design.scale,
                        "Front",
                        design.artBox,
                      ),
                      backTextBox: refitTextBox(
                        design.backTextBox,
                        design.text,
                        font,
                        design.layout || "Straight",
                        product.id,
                        design.place,
                        design.scale,
                        "Back",
                        design.backBox,
                      ),
                    })
                  }
                  style={{ fontFamily: FONTS[font].family + ", sans-serif" }}
                >
                  Ag
                  <span>{font}</span>
                </button>
              ))}
            </div>
            <h4>
              Text layout <span>{design.layout}</span>
            </h4>
            <div className="layouts" role="group" aria-label="Text layout">
              {TEXT_LAYOUTS.map((layout) => (
                <button
                  key={layout}
                  type="button"
                  aria-pressed={design.layout === layout}
                  onClick={() => {
                    const artBox =
                      design.artNat && hasFront(design.place)
                        ? fitArt(
                            design.artNat,
                            product.id,
                            design.place,
                            design.scale,
                            design.text,
                            "Front",
                            layout,
                          )
                        : design.artBox
                    const backBox =
                      design.artNat && hasBack(design.place)
                        ? fitArt(
                            design.artNat,
                            product.id,
                            design.place,
                            design.scale,
                            design.text,
                            "Back",
                            layout,
                          )
                        : design.backBox
                    change({
                      layout,
                      artBox,
                      backBox,
                      textBox: refitTextBox(
                        design.textBox,
                        design.text,
                        design.font || "Block",
                        layout,
                        product.id,
                        design.place,
                        design.scale,
                        "Front",
                        artBox,
                      ),
                      backTextBox: refitTextBox(
                        design.backTextBox,
                        design.text,
                        design.font || "Block",
                        layout,
                        product.id,
                        design.place,
                        design.scale,
                        "Back",
                        backBox,
                      ),
                    })
                  }}
                >
                  {layout}
                </button>
              ))}
            </div>
            {design.text.trim() && (
              <>
                <h4>
                  Text color <span>{design.ink}</span>
                </h4>
                <div className="colors" role="group" aria-label="Text color">
                  {(Object.keys(COLORS) as ColorName[]).map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-pressed={design.ink === color}
                      onClick={() => change({ ink: color })}
                      aria-label={color + " text"}
                      title={color}
                      style={{ "--chip": COLORS[color] } as CSSProperties}
                    />
                  ))}
                </div>
              </>
            )}
            {(design.text || design.art) && (
              <div className="adjust">
                <label>
                  Placement
                  <select
                    value={design.place}
                    onChange={(event) => {
                      const place = event.target.value as Place
                      const side: Side = place === "Back" ? "Back" : "Front"
                      change({
                        place,
                        side,
                        artBox:
                          design.artNat && hasFront(place)
                            ? fitArt(
                                design.artNat,
                                product.id,
                                place,
                                design.scale,
                                design.text,
                                "Front",
                                design.layout,
                              )
                            : hasFront(place)
                              ? design.artBox
                              : null,
                        backBox:
                          design.artNat && hasBack(place)
                            ? design.backBox ||
                              fitArt(
                                design.artNat,
                                product.id,
                                place,
                                design.scale,
                                design.text,
                                "Back",
                                design.layout,
                              )
                            : hasBack(place)
                              ? design.backBox
                              : null,
                        textBox: null,
                        backTextBox: null,
                      })
                      setSelected(
                        design.art ? "art" : design.text.trim() ? "text" : null,
                      )
                    }}
                  >
                    <option>Center</option>
                    <option>Left chest</option>
                    <option>Back</option>
                    <option>Front and back</option>
                  </select>
                </label>
                <label>
                  Print size · {design.scale}%
                  <input
                    type="range"
                    min={30}
                    max={160}
                    value={design.scale}
                    onChange={(event) => {
                      const scale = +event.target.value
                      change({
                        scale,
                        artBox: design.artBox
                          ? scaleBox(design.artBox, design.scale, scale)
                          : design.artBox,
                        backBox: design.backBox
                          ? scaleBox(design.backBox, design.scale, scale)
                          : design.backBox,
                        textBox: design.textBox
                          ? scaleBox(design.textBox, design.scale, scale)
                          : design.textBox,
                        backTextBox: design.backTextBox
                          ? scaleBox(design.backTextBox, design.scale, scale)
                          : design.backTextBox,
                      })
                    }}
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
          font={order?.font}
          layout={order?.layout}
          side={order?.place === "Back" ? "Back" : order?.side || "Front"}
          artBox={
            order?.place === "Back" ? order?.backBox || order?.artBox : order?.artBox
          }
          textBox={
            order?.place === "Back"
              ? order?.backTextBox || order?.textBox
              : order?.textBox
          }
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
        order.text &&
          "Text “" +
            order.text +
            "” in " +
            order.ink +
            ", " +
            (order.font || "Block") +
            ", " +
            (order.layout || "Straight"),
        order.file && "Artwork file " + order.file,
        order.place &&
          order.id < 10 &&
          order.place + " print, " + order.scale + "%",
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
        description: [
          order.color,
          order.text,
          order.place,
          order.font,
          order.layout,
        ]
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
