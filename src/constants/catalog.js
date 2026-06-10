export const initialAddress = {
  receiverName: '',
  receiverPhone: '',
  provinceId: 202,
  provinceName: 'Da Nang',
  districtId: 1524,
  districtName: 'Hai Chau',
  wardCode: '40101',
  wardName: 'Thach Thang',
  detailAddress: '',
  defaultAddress: true,
}

export const fallbackProducts = [
  {
    id: 'demo-ring',
    name: 'Nhẫn kim cương Solenne',
    description: 'Nhẫn vàng trắng 18K, chủ đá kim cương và dải đá tấm mảnh.',
    brand: { id: 'demo-brand-1', name: 'Maison Lumi' },
    category: { id: 'demo-cat-1', name: 'Nhẫn' },
    material: 'Vàng trắng',
    goldAge: '18K',
    stoneType: 'Kim cương',
    thumbnailUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80',
    variants: [{ id: 'demo-ring-52', sku: 'SLN-R52', size: '52', price: 32900000, active: true }],
  },
  {
    id: 'demo-necklace',
    name: 'Dây chuyền Aurora Pearl',
    description: 'Dây chuyền ngọc trai phối charm vàng hồng dùng hằng ngày.',
    brand: { id: 'demo-brand-2', name: 'Aurora' },
    category: { id: 'demo-cat-2', name: 'Dây chuyền' },
    material: 'Vàng hồng',
    goldAge: '14K',
    stoneType: 'Ngọc trai',
    thumbnailUrl: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
    variants: [{ id: 'demo-necklace-42', sku: 'ARP-N42', size: '42cm', price: 12800000, active: true }],
  },
]

export const demoCategories = [
  { id: 'demo-cat-1', name: 'Nhẫn' },
  { id: 'demo-cat-2', name: 'Dây chuyền' },
]

export const demoBrands = [
  { id: 'demo-brand-1', name: 'Maison Lumi' },
  { id: 'demo-brand-2', name: 'Aurora' },
]
