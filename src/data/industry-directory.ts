export const industries = [
  ['electronics-smart-hardware','Electronics & smart hardware','Shenzhen, Dongguan, Huizhou','PCB assembly, battery packs and device testing'],
  ['small-home-appliances','Small home appliances','Cixi, Shunde, Zhongshan','Fan controls, heater specifications and final testing'],
  ['injection-molding-tooling','Injection molding & tooling','Ningbo, Dongguan','Mold steel, ownership and T1 trials'],
  ['bicycles-e-bikes','Bicycles & e-bikes','Tianjin, Wuxi, Pingxiang','Bike components, electric systems and sizing'],
  ['textiles-fabrics','Textiles & fabrics','Keqiao, Nantong','Fabric weight, dye lots and bedding dimensions'],
  ['footwear','Footwear','Wenzhou, Jinjiang, Dongguan','Shoe construction, fit and production samples'],
  ['bags-luggage','Bags & luggage','Baigou, Pinghu, Haining, Guangzhou','Handbag materials, backpacks and suitcase hardware'],
  ['eyewear','Eyewear','Danyang, Wenzhou, Xiamen','Optical lenses, frame fit and sunglasses'],
  ['beauty-packaging','Beauty & packaging','Yuyao, Ningbo','Cosmetic pumps, sprayers and formula compatibility'],
  ['toys-gifts-commodities','Toys, gifts & commodities','Chenghai, Dongguan, Yiwu','Plush toys, safety documents and samples'],
  ['furniture-home-furnishing','Furniture & home furnishing','Foshan, Dongguan, Anji','Materials, frame construction and packing'],
].map(([slug, name, places, checks]) => ({slug,name,places,checks,href:'/industries/'+slug+'/'}));
