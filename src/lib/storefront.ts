export const PHONE = "804-840-6245"
export const EMAIL = "info@scorchedfabrics.com"
export const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"] as const

export const COLORS = {
  Black: "#252425",
  White: "#faf9f5",
  Navy: "#23314a",
  Gray: "#a09e9b",
  Red: "#b4222a",
  Blue: "#2556ae",
  Green: "#214e3e",
  Yellow: "#ffc737",
  Orange: "#ec5a21",
  Purple: "#694a81",
  Pink: "#ffb0bf",
  Brown: "#694639",
} as const

export type ColorName = keyof typeof COLORS
export type SizeName = (typeof SIZES)[number]

export type Product = {
  name: string
  price: number
  id: number
  sub: string
  color?: ColorName
  photo?: string
}

export type BagItem = {
  key: number
  id: number
  text: string
  color: ColorName
  ink: ColorName
  place: "Center" | "Left chest"
  scale: number
  art: string | null
  file: string
  sizes: Partial<Record<SizeName, number>>
}

export type PanelType =
  | "menu"
  | "design"
  | "merch"
  | "quote"
  | "contact"
  | "bag"
  | "search"

export type PanelView = {
  type: PanelType
  product?: Product
  options?: Partial<BagItem>
}

export const PRODUCTS: Product[] = (
  [
    ["Basic T-Shirt", 15, 0, "Everyday fit", "Gray"],
    ["Pullover Hoodie", 35.99, 1, "Kangaroo pocket", "Brown"],
    ["Crewneck", 30.99, 2, "Classic sweatshirt", "White"],
    ["Premium Tee", 20.99, 3, "Super-soft feel", "Black"],
  ] as const
).map(([name, price, id, sub, color]) => ({ name, price, id, sub, color }))

export const MERCH: Product[] = (
  [
    ["Stay Grounded", 22.5, 14, "Box tee"],
    ["Bronx NY", 27.5, 18, "Oversized high neck tee"],
    ["Ramen Cat", 42.5, 13, "Heavyweight crewneck"],
    ["Cat Art", 32.5, 15, "Oversized faded tee"],
    ["Take It Easy", 31.5, 11, "T-Shirt"],
    ["No Risk, No Reward", 31.5, 12, "T-Shirt"],
    ["Talking to My Cat", 20, 17, "Heavyweight tee"],
    ["I Survived la Chancla", 20, 10, "Cropped T-shirt"],
  ] as const
).map(([name, price, id, sub]) => ({
  name,
  price,
  id,
  sub,
  photo: `/assets/shop${id}.webp`,
}))

export const ALL_PRODUCTS = [...PRODUCTS, ...MERCH]

export const SCENES = [
  ["tee", 3, "Gold phoenix print on a washed black premium tee"],
  ["hood", 1, "Ivory lilies printed on a black hoodie"],
  ["crew", 2, "Horse illustration printed on an ivory crewneck"],
] as const

export const FAQ = [
  [
    "Can I order just one shirt?",
    "Yes. You can request a single piece or mix sizes for a group. Tell us the quantity by size when you build your design.",
  ],
  [
    "What files work best?",
    "Use a transparent PNG at your intended print size, ideally 300 DPI. The studio also accepts JPEG and WebP files up to 10 MB. Keep the original file to attach to your email.",
  ],
  [
    "Can I print on the back?",
    "Yes. The online mockup shows a front print. Describe a back print or extra placements in your quote request so we can confirm the layout and cost.",
  ],
  [
    "How does pricing work?",
    "The product prices are starting estimates. Share your artwork, garment choices, quantities and destination for a final quote before ordering.",
  ],
  [
    "How soon can I get my order?",
    "Timing depends on the garments, quantity and delivery address. Put your deadline in the quote request so we can confirm availability before you commit.",
  ],
] as const

export const PANEL_TITLES: Record<PanelType, string> = {
  menu: "Menu",
  design: "Design studio",
  merch: "Official merch",
  quote: "Get a quote",
  contact: "Contact the shop",
  bag: "Your bag",
  search: "Search",
}

export function asset(file: string) {
  return `/assets/${file}.webp`
}

export function price(value: number) {
  return `$${value.toFixed(2)}`
}

export function findProduct(id: number) {
  return ALL_PRODUCTS.find((product) => product.id === id)
}

export function countSizes(sizes: Partial<Record<string, number>>) {
  return Object.values(sizes).reduce<number>((total, qty) => total + Number(qty || 0), 0)
}

export function sizeDetail(sizes: Partial<Record<string, number>>) {
  return Object.entries(sizes)
    .filter(([, qty]) => qty)
    .map(([size, qty]) => `${size} × ${qty}`)
    .join(", ")
}

export function contrastInk(color: ColorName): ColorName {
  return ["White", "Yellow", "Pink", "Gray"].includes(color) ? "Black" : "White"
}

export function isColorName(value: string): value is ColorName {
  return value in COLORS
}
