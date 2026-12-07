export type ProductCategory =
  | 'Fashion & Clothing'
  | 'Traditional Elegance'
  | 'Classic White Sneakers'
  | 'Classic Casual Jacket'
  | 'Modern Cookware Set'
  | 'Kitchen Utensil Set'
  | 'Modern Living Room Sofa'
  | 'Minimalist Wooden Chair'
  | 'Modern Wall Decoration'
  | 'Kitchen Materials'
  | 'Furniture'
  | 'Electronics'
  | 'Beauty & Personal Care'
  | 'Home Decoration'
  | 'Sports & Fitness'

export type Product = {
  id: number
  name: string
  category: ProductCategory
  price: number
  image: string
  colorImages: Record<string, string>
  description: string
  colors: string[]
  sizes?: string[]
  materials: string[]
  specifications: string[]
}

type ProductSeed = Omit<
  Product,
  'colorImages' | 'colors' | 'sizes' | 'materials' | 'specifications'
>

type ProductOptions = Pick<
  Product,
  'colors' | 'sizes' | 'materials' | 'specifications'
>

export const categories: ProductCategory[] = [
  'Fashion & Clothing',
  'Traditional Elegance',
  'Classic White Sneakers',
  'Classic Casual Jacket',
  'Modern Cookware Set',
  'Kitchen Utensil Set',
  'Modern Living Room Sofa',
  'Minimalist Wooden Chair',
  'Modern Wall Decoration',
  'Kitchen Materials',
  'Furniture',
  'Electronics',
  'Beauty & Personal Care',
  'Home Decoration',
  'Sports & Fitness',
]

const productOptions: Record<ProductCategory, ProductOptions> = {
  'Fashion & Clothing': {
    colors: ['Black', 'Brown', 'Navy'],
    sizes: ['S', 'M', 'L', 'XL'],
    materials: ['Cotton', 'Polyester'],
    specifications: ['Casual style', 'Regular fit', 'Long sleeves'],
  },
  'Traditional Elegance': {
    colors: ['White'],
    sizes: ['S', 'M', 'L', 'XL'],
    materials: ['Fabric'],
    specifications: [
      'Traditional Habesha style',
      'Decorative tibeb trim',
      'Full-length gown',
    ],
  },
  'Classic White Sneakers': {
    colors: ['White', 'Black', 'Brown', 'Pink', 'Gray'],
    sizes: ['6', '7', '8', '9', '10', '11'],
    materials: ['Mixed materials'],
    specifications: [
      'Low-top sneaker design',
      'Lace-up closure',
      'Everyday casual style',
    ],
  },
  'Classic Casual Jacket': {
    colors: ['Black', 'White', 'Beige', 'Navy'],
    sizes: ['S', 'M', 'L', 'XL'],
    materials: ['Mixed materials'],
    specifications: [
      'Casual outerwear style',
      'Long sleeves',
      'Everyday wear',
    ],
  },
  'Modern Cookware Set': {
    colors: ['Silver', 'Black', 'Cream', 'Brown'],
    materials: ['Stainless Steel', 'Nonstick-coated cookware', 'Mixed materials'],
    specifications: [
      'Cookware set for everyday cooking',
      'Multiple pots and pans',
      'Kitchen use',
    ],
  },
  'Kitchen Utensil Set': {
    colors: ['Black', 'Silver', 'Brown'],
    materials: ['Stainless Steel', 'Mixed materials'],
    specifications: [
      'Kitchen tools for everyday cooking',
      'Multiple utensils and accessories',
      'Kitchen use',
    ],
  },
  'Modern Living Room Sofa': {
    colors: ['Beige', 'Brown', 'Cream', 'Gray', 'Blue', 'Green', 'Navy'],
    materials: ['Fabric', 'Wood'],
    specifications: [
      'Modern living room design',
      'Comfortable seating',
      'Living room furniture',
    ],
  },
  'Minimalist Wooden Chair': {
    colors: ['Beige', 'Cream', 'Green', 'Gray', 'Blue'],
    materials: ['Wood', 'Fabric'],
    specifications: [
      'Modern accent chair design',
      'Wooden frame or legs',
      'Comfortable seating',
    ],
  },
  'Modern Wall Decoration': {
    colors: ['Beige', 'Brown', 'Green', 'Gold', 'Black', 'Red'],
    materials: ['Wood', 'Metal', 'Mixed materials'],
    specifications: [
      'Decorative wall art',
      'Indoor home decoration',
      'Modern design',
    ],
  },
  'Kitchen Materials': {
    colors: ['Black', 'Silver', 'Gold'],
    materials: ['Stainless Steel', 'Aluminium'],
    specifications: ['Multiple cooking pieces', 'Easy to clean', 'Kitchen essential'],
  },
  Furniture: {
    colors: ['Gray', 'Cream', 'Green'],
    materials: ['Fabric', 'Velvet', 'Leather'],
    specifications: ['Modern design', 'Comfortable seating'],
  },
  Electronics: {
    colors: ['Black', 'White', 'Blue'],
    materials: ['Plastic', 'Metal'],
    specifications: ['Wireless connection', 'Rechargeable battery'],
  },
  'Beauty & Personal Care': {
    colors: ['Pink', 'White'],
    materials: ['Product set'],
    specifications: ['Personal care', 'Gift-ready packaging'],
  },
  'Home Decoration': {
    colors: ['Black', 'White', 'Gold'],
    materials: ['Metal', 'Glass'],
    specifications: ['Modern design', 'Indoor decoration'],
  },
  'Sports & Fitness': {
    colors: ['Black', 'Blue', 'Red'],
    materials: ['Rubber', 'Metal'],
    specifications: ['Home fitness', 'Exercise equipment'],
  },
}

const productSeeds: ProductSeed[] = [
  {
    id: 1,
    name: 'Classic Casual Jacket',
    category: 'Classic Casual Jacket',
    price: 59.99,
    image: '/image%206/photo_2026-11-25_15-02-15.jpg',
    description: 'A classic black zip jacket for everyday wear.',
  },
  {
    id: 2,
    name: 'Classic White Sneakers',
    category: 'Classic White Sneakers',
    price: 45.99,
    image: '/image7/photo_2026-11-25_15-01-37.jpg',
    description: 'Clean white low-top sneakers for everyday casual wear.',
  },
  {
    id: 3,
    name: 'Modern Cookware Set',
    category: 'Modern Cookware Set',
    price: 89.99,
    image: '/image%205/photo_2026-11-25_15-02-45.jpg',
    description: 'A versatile stainless-steel cookware assortment for everyday cooking.',
  },
  {
    id: 4,
    name: 'Kitchen Utensil Set',
    category: 'Kitchen Utensil Set',
    price: 24.99,
    image: '/images4/photo_2026-11-25_15-03-16.jpg',
    description: 'A dark-finish collection of useful tools for everyday cooking.',
  },
  {
    id: 5,
    name: 'Modern Living Room Sofa',
    category: 'Modern Living Room Sofa',
    price: 499.99,
    image: '/images3/photo_2026-11-25_15-03-47.jpg',
    description: 'A modern sofa collection shown in a range of neutral colors.',
  },
  {
    id: 6,
    name: 'Minimalist Wooden Chair',
    category: 'Minimalist Wooden Chair',
    price: 129.99,
    image: '/images2/photo_2026-11-25_15-04-16.jpg',
    description: 'A sculpted accent chair with a warm wooden frame and soft upholstery.',
  },
  {
    id: 7,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: 79.99,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=700',
    description: 'Wireless headphones for music and calls.',
  },
  {
    id: 8,
    name: 'Smart Watch',
    category: 'Electronics',
    price: 99.99,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700',
    description: 'A modern watch for everyday activities.',
  },
  {
    id: 9,
    name: 'Skincare Collection',
    category: 'Beauty & Personal Care',
    price: 39.99,
    image: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=700',
    description: 'A skincare collection for your daily routine.',
  },
  {
    id: 10,
    name: 'Beauty Makeup Set',
    category: 'Beauty & Personal Care',
    price: 34.99,
    image: '/p1/photo_2026-11-30_14-17-25.jpg',
    description:
      'A makeup assortment shown with palettes, lip products, face makeup, mascara, and brushes.',
  },
  {
    id: 11,
    name: 'Decorative Gold Floor Lamp',
    category: 'Home Decoration',
    price: 49.99,
    image: '/image9/photo_2026-11-30_14-18-51.jpg',
    description: 'A gold floor lamp with a soft fabric shade for a warm home atmosphere.',
  },
  {
    id: 12,
    name: 'Modern Wall Decoration',
    category: 'Modern Wall Decoration',
    price: 29.99,
    image: '/images1/photo_2026-11-25_15-04-39.jpg',
    description: 'A sculptural leaf wall piece in warm neutral and wood tones.',
  },
  {
    id: 13,
    name: 'Fitness Training Dumbbells',
    category: 'Sports & Fitness',
    price: 44.99,
    image: 'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=700',
    description: 'Dumbbells for strength training at home.',
  },
  {
    id: 14,
    name: 'Yoga Exercise Mat',
    category: 'Sports & Fitness',
    price: 24.99,
    image: 'https://images.unsplash.com/photo-1592432678016-e910b452f9a2?w=700',
    description: 'A comfortable mat for yoga and floor exercises.',
  },
  {
    id: 15,
    name: 'Golden Horizon Gown',
    category: 'Traditional Elegance',
    price: 149.99,
    image: '/images/dress-gold-hem.jpg',
    description: 'White Habesha gown with elegant gold geometric tibeb.',
  },
  {
    id: 16,
    name: 'Crimson Heritage Dress',
    category: 'Traditional Elegance',
    price: 139.99,
    image: '/images/dress-crimson-trim.jpg',
    description: 'White dress with beautiful crimson tibeb details.',
  },
  {
    id: 17,
    name: 'Golden Tibeb Gown',
    category: 'Traditional Elegance',
    price: 159.99,
    image: '/images/73582.jpg',
    description: 'White Habesha gown with bold golden geometric tibeb.',
  },
  {
    id: 18,
    name: 'Yellow Accent Habesha Dress',
    category: 'Traditional Elegance',
    price: 129.99,
    image: '/images/73583.jpg',
    description: 'Traditional white dress finished with bright yellow tibeb.',
  },
  {
    id: 19,
    name: 'Classic White Habesha Dress',
    category: 'Traditional Elegance',
    price: 149.99,
    image: '/images/73696.jpg',
    description: 'Elegant white gown with delicate traditional embroidery.',
  },
  {
    id: 20,
    name: 'Embroidered Heritage Gown',
    category: 'Traditional Elegance',
    price: 169.99,
    image: '/images/73698.jpg',
    description: 'A graceful Habesha gown with richly patterned gold details.',
  },
  {
    id: 21,
    name: 'Black Contrast-Sole Sneakers',
    category: 'Classic White Sneakers',
    price: 49.99,
    image: '/image7/photo_2026-11-25_15-01-28.jpg',
    description: 'Black lace-up sneakers with a clean white contrast sole.',
  },
  {
    id: 22,
    name: 'White Court Sneakers',
    category: 'Classic White Sneakers',
    price: 45.99,
    image: '/image7/photo_2026-11-25_15-01-42.jpg',
    description: 'Simple white lace-up sneakers with a classic low-top shape.',
  },
  {
    id: 23,
    name: 'White Minimal Lace-Up Sneakers',
    category: 'Classic White Sneakers',
    price: 47.99,
    image: '/image7/photo_2026-11-25_15-01-50.jpg',
    description: 'Minimal white sneakers with a lightweight everyday style.',
  },
  {
    id: 24,
    name: 'Pink Accent Sneakers',
    category: 'Classic White Sneakers',
    price: 52.99,
    image: '/image7/photo_2026-11-25_15-01-56.jpg',
    description: 'White lace-up sneakers with soft pink accent panels.',
  },
  {
    id: 25,
    name: 'Brown Casual Sneakers',
    category: 'Classic White Sneakers',
    price: 54.99,
    image: '/image7/photo_2026-11-25_15-02-02.jpg',
    description: 'Brown low-top sneakers with a light-colored sole.',
  },
  {
    id: 26,
    name: 'Neutral Everyday Sneakers',
    category: 'Classic White Sneakers',
    price: 59.99,
    image: '/image7/photo_2026-11-25_15-02-07.jpg',
    description: 'A neutral-toned sneaker selection for everyday outfits.',
  },
  {
    id: 27,
    name: 'Belted Black Coat',
    category: 'Classic Casual Jacket',
    price: 79.99,
    image: '/image%206/photo_2026-11-25_15-02-22.jpg',
    description: 'A black button-front coat with a matching waist belt.',
  },
  {
    id: 28,
    name: 'Fleece-Lined Hooded Jacket',
    category: 'Classic Casual Jacket',
    price: 64.99,
    image: '/image%206/photo_2026-11-25_15-02-27.jpg',
    description: 'A black zip-up hooded jacket with a soft light lining.',
  },
  {
    id: 29,
    name: 'Cream Puffer Jacket',
    category: 'Classic Casual Jacket',
    price: 89.99,
    image: '/image%206/photo_2026-11-25_15-02-31.jpg',
    description: 'A warm cream-colored puffer jacket with a high collar.',
  },
  {
    id: 30,
    name: 'Black Zip-Up Jacket',
    category: 'Classic Casual Jacket',
    price: 54.99,
    image: '/image%206/photo_2026-11-25_15-02-36.jpg',
    description: 'A lightweight black zip-up jacket with a simple design.',
  },
  {
    id: 31,
    name: 'Everyday Hooded Jackets',
    category: 'Classic Casual Jacket',
    price: 49.99,
    image: '/image%206/photo_2026-11-25_15-02-41.jpg',
    description: 'A selection of zip-up hooded jackets in versatile colors.',
  },
  {
    id: 32,
    name: 'Nonstick Pot and Pan Set',
    category: 'Modern Cookware Set',
    price: 109.99,
    image: '/image%205/photo_2026-11-25_15-02-49.jpg',
    description: 'A coordinated nonstick pot and pan set with matching utensils.',
  },
  {
    id: 33,
    name: 'Floral Cookware Set',
    category: 'Modern Cookware Set',
    price: 119.99,
    image: '/image%205/photo_2026-11-25_15-02-53.jpg',
    description: 'Cream-colored cookware decorated with a delicate floral pattern.',
  },
  {
    id: 34,
    name: 'Cast-Iron Style Cookware Set',
    category: 'Modern Cookware Set',
    price: 129.99,
    image: '/image%205/photo_2026-11-25_15-02-57.jpg',
    description: 'A dark cookware set with sturdy pots, lids, and pans.',
  },
  {
    id: 35,
    name: 'Black Lidded Cookware Set',
    category: 'Modern Cookware Set',
    price: 99.99,
    image: '/image%205/photo_2026-11-25_15-03-01.jpg',
    description: 'A modern black pot set with glass lids and wood-tone handles.',
  },
  {
    id: 36,
    name: 'Colorful Cookware Collection',
    category: 'Modern Cookware Set',
    price: 149.99,
    image: '/image%205/photo_2026-11-25_15-03-08.jpg',
    description: 'A collection of cookware sets shown in several colors and finishes.',
  },
  {
    id: 37,
    name: 'Complete Kitchen Cookware Set',
    category: 'Modern Cookware Set',
    price: 179.99,
    image: '/image%205/photo_2026-11-25_15-03-13.jpg',
    description: 'A complete cookware assortment with pots, pans, and kitchen tools.',
  },
  {
    id: 38,
    name: 'Stainless Steel Grater Set',
    category: 'Kitchen Utensil Set',
    price: 29.99,
    image: '/images4/photo_2026-11-25_15-03-20.jpg',
    description: 'A set of stainless steel graters for preparing ingredients.',
  },
  {
    id: 39,
    name: 'Stackable Mixing Bowl Set',
    category: 'Kitchen Utensil Set',
    price: 34.99,
    image: '/images4/photo_2026-11-25_15-03-24.jpg',
    description: 'Nested stainless steel bowls for mixing and food preparation.',
  },
  {
    id: 40,
    name: 'Stainless Steel Colander Set',
    category: 'Kitchen Utensil Set',
    price: 24.99,
    image: '/images4/photo_2026-11-25_15-03-27.jpg',
    description: 'Nested perforated colanders for rinsing and draining food.',
  },
  {
    id: 41,
    name: 'Mesh Skimmer Spoon Set',
    category: 'Kitchen Utensil Set',
    price: 19.99,
    image: '/images4/photo_2026-11-25_15-03-31.jpg',
    description: 'Long-handled wire skimmers for lifting and draining food.',
  },
  {
    id: 42,
    name: 'Measuring Bowl and Tool Set',
    category: 'Kitchen Utensil Set',
    price: 39.99,
    image: '/images4/photo_2026-11-25_15-03-39.jpg',
    description: 'A set of measuring bowls and kitchen tools for food prep.',
  },
  {
    id: 43,
    name: 'Food Storage Container Set',
    category: 'Kitchen Utensil Set',
    price: 34.99,
    image: '/images4/photo_2026-11-25_15-03-43.jpg',
    description: 'Stackable food containers with lids for storing ingredients.',
  },
  {
    id: 44,
    name: 'Curved Gray Sectional Sofa',
    category: 'Modern Living Room Sofa',
    price: 899.99,
    image: '/images3/photo_2026-11-25_15-03-50.jpg',
    description: 'A curved gray sectional with a low-profile wooden base.',
  },
  {
    id: 45,
    name: 'Cream Modern Sofa',
    category: 'Modern Living Room Sofa',
    price: 699.99,
    image: '/images3/photo_2026-11-25_15-03-54.jpg',
    description: 'A cream two-seat sofa with clean lines and slim legs.',
  },
  {
    id: 46,
    name: 'Blue Contemporary Loveseat',
    category: 'Modern Living Room Sofa',
    price: 549.99,
    image: '/images3/photo_2026-11-25_15-03-58.jpg',
    description: 'A compact blue loveseat with coordinating accent cushions.',
  },
  {
    id: 47,
    name: 'Sage Green Sofa Set',
    category: 'Modern Living Room Sofa',
    price: 999.99,
    image: '/images3/photo_2026-11-25_15-04-05.jpg',
    description: 'A sage green sofa and matching armchair with wood-tone legs.',
  },
  {
    id: 48,
    name: 'Navy Sectional Sofa',
    category: 'Modern Living Room Sofa',
    price: 1099.99,
    image: '/images3/photo_2026-11-25_15-04-09.jpg',
    description: 'A spacious navy sectional with a chaise and accent pillows.',
  },
  {
    id: 49,
    name: 'Classic Cream Sofa',
    category: 'Modern Living Room Sofa',
    price: 849.99,
    image: '/images3/photo_2026-11-25_15-04-12.jpg',
    description: 'A bright cream sofa with matching cushions and a timeless shape.',
  },
  {
    id: 50,
    name: 'Cream Lounge Chair',
    category: 'Minimalist Wooden Chair',
    price: 179.99,
    image: '/images2/photo_2026-11-25_15-04-23.jpg',
    description: 'A cream accent chair with curved wooden legs and arms.',
  },
  {
    id: 51,
    name: 'Designer Armchair Collection',
    category: 'Minimalist Wooden Chair',
    price: 199.99,
    image: '/images2/photo_2026-11-25_15-04-27.jpg',
    description: 'A selection of modern armchairs in varied upholstery styles.',
  },
  {
    id: 52,
    name: 'Modern Accent Chair Collection',
    category: 'Minimalist Wooden Chair',
    price: 189.99,
    image: '/images2/photo_2026-11-25_15-04-31.jpg',
    description: 'A collection of contemporary accent chairs in neutral shades.',
  },
  {
    id: 53,
    name: 'Blue Wingback Chair',
    category: 'Minimalist Wooden Chair',
    price: 219.99,
    image: '/images2/photo_2026-11-25_15-04-35.jpg',
    description: 'A deep blue upholstered wingback chair with a tall back.',
  },
  {
    id: 54,
    name: 'Bird and Branch Wall Art',
    category: 'Modern Wall Decoration',
    price: 89.99,
    image: '/images1/photo_2026-11-25_15-04-43.jpg',
    description: 'A colorful metal wall sculpture featuring birds and leafy branches.',
  },
  {
    id: 55,
    name: 'Framed Abstract Wall Art',
    category: 'Modern Wall Decoration',
    price: 119.99,
    image: '/images1/photo_2026-11-25_15-04-47.jpg',
    description: 'A framed abstract artwork displayed in a softly lit living room.',
  },
  {
    id: 56,
    name: 'Textured Neutral Wall Art',
    category: 'Modern Wall Decoration',
    price: 79.99,
    image: '/images1/photo_2026-11-25_15-04-51.jpg',
    description: 'A textured abstract wall piece in layered beige and taupe tones.',
  },
  {
    id: 57,
    name: 'Gold Wall Vase Set',
    category: 'Modern Wall Decoration',
    price: 69.99,
    image: '/images1/photo_2026-11-25_15-04-54.jpg',
    description: 'A pair of gold-tone wall vases styled with dried botanicals.',
  },
  {
    id: 58,
    name: 'Red and Black Bird Wall Art',
    category: 'Modern Wall Decoration',
    price: 99.99,
    image: '/images1/photo_2026-11-25_15-04-58.jpg',
    description: 'A framed bird sculpture with bold red and black details.',
  },
]

export const products: Product[] = productSeeds.map((product) => ({
  ...product,
  colorImages: {},
  ...productOptions[product.category],
}))

export const lightingCollection = [
  {
    slug: 'woven-orb-table-lamp',
    name: 'Woven Orb Table Lamp',
    image: '/image9/photo_2026-11-30_14-18-30.jpg',
    type: 'Table lamp',
    description: 'A table lamp with a spherical woven-looking shade.',
    visibleFeatures: 'Globe-shaped shade and curved dark support.',
  },
  {
    slug: 'ivory-ceramic-table-lamp',
    name: 'Ivory Ceramic Table Lamp',
    image: '/image9/photo_2026-11-30_14-18-34.jpg',
    type: 'Table lamp',
    description: 'A table lamp with a ribbed, light-colored base and fabric-looking shade.',
    visibleFeatures: 'Rounded base and wide drum shade.',
  },
  {
    slug: 'pink-adjustable-desk-lamp',
    name: 'Pink Adjustable Desk Lamp',
    image: '/image9/photo_2026-11-30_14-18-42.jpg',
    type: 'Desk lamp',
    description: 'A pink desk lamp with an angled shade and slim stand.',
    visibleFeatures: 'Angled shade, narrow stem, and round base.',
  },
  {
    slug: 'moon-lamp',
    name: 'Moon Lamp',
    image: '/image9/photo_2026-11-30_14-18-46.jpg',
    type: 'Decorative table lamp',
    description: 'A spherical moon-patterned lamp shown on a wooden stand.',
    visibleFeatures: 'Moon-textured globe and small display stand.',
  },
  {
    slug: 'decorative-gold-floor-lamp',
    name: 'Decorative Gold Floor Lamp',
    image: '/image9/photo_2026-11-30_14-18-51.jpg',
    productId: 11,
    type: 'Floor lamp',
    description: 'A floor lamp with a gold-tone stem and a light-colored shade.',
    visibleFeatures: 'Tall profile, rounded base, and stacked decorative stem details.',
  },
  {
    slug: 'standing-lamp-collection',
    name: 'Standing Lamp Collection',
    image: '/image9/photo_2026-11-30_14-18-55.jpg',
    type: 'Floor lamp collection image',
    description: 'A collage showing several different standing lamp designs.',
    visibleFeatures: 'Multiple styles and designs are pictured.',
  },
  {
    slug: 'brass-chandelier',
    name: 'Brass Chandelier',
    image: '/image9/photo_2026-11-30_14-18-59.jpg',
    type: 'Chandelier',
    description: 'A hanging chandelier with a brass-colored frame and candle-style bulbs.',
    visibleFeatures: 'Multiple curved arms and candle-shaped lights.',
  },
  {
    slug: 'chandelier-collection',
    name: 'Chandelier Collection',
    image: '/image9/photo_2026-11-30_14-19-03.jpg',
    type: 'Chandelier collection image',
    description: 'A collage showing several different chandelier designs.',
    visibleFeatures: 'Multiple hanging-light styles are pictured.',
  },
  {
    slug: 'wall-sconce-collection',
    name: 'Wall Sconce Collection',
    image: '/image9/photo_2026-11-30_14-19-07.jpg',
    type: 'Wall sconce collection image',
    description: 'A collage showing several wall-mounted light designs.',
    visibleFeatures: 'Different shades, frames, and light forms are pictured.',
  },
  {
    slug: 'botanical-globe-wall-sconce',
    name: 'Botanical Globe Wall Sconce',
    image: '/image9/photo_2026-11-30_14-20-02.jpg',
    type: 'Wall sconce',
    description: 'A wall-mounted light with two globe-shaped shades and a branch-like frame.',
    visibleFeatures: 'Two round shades on a branching support.',
  },
  {
    slug: 'brass-wall-sconce',
    name: 'Brass Wall Sconce',
    image: '/image9/photo_2026-11-30_14-20-07.jpg',
    type: 'Wall sconce',
    description: 'A wall-mounted light with a brass-colored arm and fabric-looking shade.',
    visibleFeatures: 'Round wall plate, narrow arm, and tapered shade.',
  },
  {
    slug: 'bird-inspired-wall-sconce',
    name: 'Bird-Inspired Wall Sconce',
    image: '/image9/photo_2026-11-30_14-20-10.jpg',
    type: 'Wall sconce',
    description: 'A wall-mounted light shaped like a bird with a long tail-like element.',
    visibleFeatures: 'Bird-like form and dark circular wall mount.',
  },
]

export const beautyCollection = [
  {
    slug: 'pink-boxed-skincare-set',
    name: 'Pink Boxed Skincare Set',
    image: '/p1/photo_2026-11-30_14-16-52.jpg',
    description:
      'The photo shows a pink boxed assortment of skincare bottles, jars, and tubes. Exact contents are not provided.',
  },
  {
    slug: 'skincare-bottles-and-creams',
    name: 'Skincare Bottles and Creams',
    image: '/p1/photo_2026-11-30_14-16-59.jpg',
    description:
      'The photo shows skincare bottles and cream jars arranged as a product assortment. Exact contents are not provided.',
  },
  {
    slug: 'green-packaged-skincare-set',
    name: 'Green-Packaged Skincare Set',
    image: '/p1/photo_2026-11-30_14-17-03.jpg',
    description:
      'The photo shows a skincare assortment in green packaging, including bottles, jars, and tubes. Exact contents are not provided.',
  },
  {
    slug: 'beauty-and-skincare-assortment',
    name: 'Beauty and Skincare Assortment',
    image: '/p1/photo_2026-11-30_14-17-09.jpg',
    description:
      'The photo shows perfume and skincare-style containers arranged together. Exact contents are not provided.',
  },
  {
    slug: 'skincare-cleanser-and-serum-set',
    name: 'Skincare Cleanser and Serum Set',
    image: '/p1/photo_2026-11-30_14-17-19.jpg',
    description:
      'The photo shows cleanser, toner, serum, and cream-style skincare containers. Exact contents are not provided.',
  },
  {
    slug: 'beauty-makeup-set',
    name: 'Beauty Makeup Set',
    image: '/p1/photo_2026-11-30_14-17-25.jpg',
    productId: 10,
    description:
      'The photo shows a makeup assortment including palettes, lip products, face makeup, mascara, and brushes. Exact item count and contents are not provided.',
  },
  {
    slug: 'pink-makeup-collection',
    name: 'Makeup Collection',
    image: '/p1/photo_2026-11-30_14-17-29.jpg',
    description:
      'The photo shows a collection of makeup products in pink-toned packaging. Exact contents are not provided.',
  },
  {
    slug: 'makeup-and-brush-assortment',
    name: 'Makeup and Brush Collection',
    image: '/p1/photo_2026-11-30_14-17-34.jpg',
    description:
      'The photo shows makeup products, brushes, and applicators. Exact contents are not provided.',
  },
  {
    slug: 'makeup-look',
    name: 'Makeup Look',
    image: '/p1/photo_2026-11-30_14-17-39.jpg',
    description:
      'The photo shows a close-up makeup look with cosmetics and brushes. This image does not specify a product set or its contents.',
  },
  {
    slug: 'pink-beauty-product-collection',
    name: 'Pink Makeup Collection',
    image: '/p1/photo_2026-11-30_14-17-43.jpg',
    description:
      'The photo shows a pink-toned assortment of makeup products. Exact contents are not provided.',
  },
  {
    slug: 'neutral-makeup-assortment',
    name: 'Makeup Product Assortment',
    image: '/p1/photo_2026-11-30_14-17-46.jpg',
    description:
      'The photo shows a neutral-toned assortment of palettes, lip products, face makeup, and brushes. Exact contents are not provided.',
  },
]
