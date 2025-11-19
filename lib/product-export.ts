export interface ProductExportRow {
  id: string;
  name: string;
  brand: string;
  category: string;
  item_type: string;
  gender: string | null;
  description: string | null;
  sku: string;
  original_price: number;
  price: number;
  discount_percentage: number | null;
  is_on_sale: boolean;
  is_new: boolean;
  is_bestseller: boolean;
  is_featured: boolean;
  trending: boolean;
  trending_type: string | null;
  subcategory: string | null;
  colors: string;
  materials: string;
  tags: string;
  sizes_available: string;
  stock_by_size: string;
  stock_by_color_size: string;
  images: string;
  image_url: string | null;
  wholesale_price: number | null;
  selling_price: number | null;
  profit_margin: number | null;
  cost_analysis: string;
  supplier_id: string | null;
  created_at: string;
  updated_at: string;
}

export function generateProductCSV(products: ProductExportRow[]): string {
  const headers = [
    'Product ID',
    'Product Name',
    'Brand',
    'Category',
    'Item Type',
    'Gender',
    'Description',
    'SKU',
    'Original Price',
    'Current Price',
    'Discount %',
    'On Sale',
    'Is New',
    'Bestseller',
    'Featured',
    'Trending',
    'Trending Type',
    'Subcategory',
    'Colors',
    'Materials',
    'Tags',
    'Sizes Available',
    'Stock by Size',
    'Stock by Color/Size',
    'Images',
    'Main Image URL',
    'Wholesale Price',
    'Selling Price',
    'Profit Margin',
    'Cost Analysis',
    'Supplier ID',
    'Created Date',
    'Updated Date'
  ];

  const csvRows = [headers.join(',')];

  products.forEach(product => {
    const row = [
      `"${product.id}"`,
      `"${product.name.replace(/"/g, '""')}"`,
      `"${product.brand.replace(/"/g, '""')}"`,
      `"${product.category.replace(/"/g, '""')}"`,
      `"${product.item_type.replace(/"/g, '""')}"`,
      `"${product.gender || 'No Gender'}"`,
      `"${product.description ? product.description.replace(/"/g, '""') : ''}"`,
      `"${product.sku}"`,
      product.original_price,
      product.price,
      product.discount_percentage || 0,
      product.is_on_sale ? 'Yes' : 'No',
      product.is_new ? 'Yes' : 'No',
      product.is_bestseller ? 'Yes' : 'No',
      product.is_featured ? 'Yes' : 'No',
      product.trending ? 'Yes' : 'No',
      `"${product.trending_type || ''}"`,
      `"${product.subcategory || ''}"`,
      `"${product.colors}"`,
      `"${product.materials}"`,
      `"${product.tags}"`,
      `"${product.sizes_available}"`,
      `"${product.stock_by_size}"`,
      `"${product.stock_by_color_size}"`,
      `"${product.images}"`,
      `"${product.image_url || ''}"`,
      product.wholesale_price || '',
      product.selling_price || '',
      product.profit_margin || '',
      `"${product.cost_analysis}"`,
      `"${product.supplier_id || ''}"`,
      `"${new Date(product.created_at).toLocaleDateString()}"`,
      `"${new Date(product.updated_at).toLocaleDateString()}"`
    ];
    csvRows.push(row.join(','));
  });

  return csvRows.join('\n');
}

export function downloadProductCSV(products: ProductExportRow[], filename?: string): void {
  const csv = generateProductCSV(products);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename || `products-export-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}