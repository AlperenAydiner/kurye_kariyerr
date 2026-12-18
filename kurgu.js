// Son Paket, ODbL 1.0. Apply to public/ankara.js at 911de64 to reproduce the modified database.
export function kurgu(d) {
  const shops = ['Köz Durağı','Döner Tezgâhı','Sıcak Simit','Dört Dilim','Közde Döner','Çatal Makarna','Çıtır Kanat','Taş Pide','Fırın Dilimi','Günlük Tencere','Tatlı Halka','Dürüm Saati']
  const fronts = ['Büfe','Kitapçı','Kırtasiye','Terzi','Çiçekçi','Market','Manav','Eczane','Berber','Pastane','Optik','Fırın','Lokanta','Kafe']
  const names = ['Yamaç','Bahçe','Vadi','Işık','Çınar','Güney','Akasya','Sedef','Serin','Ova','Lale','Kavak','Duru','Kuzey','Tepe','Ufuk','Bulut','Çam','İnci','Ada']
  const apt = id => names[id % names.length]+' '+(1+Math.floor(id/names.length))+' Apt.'
  const labels = new Map()
  d.houses.forEach((h,i)=>{if(h[3])h[3]=apt(i)})
  for (const h of d.homes) h[0]=apt(h[2])
  for (const h of d.fronts) {const name=fronts[h[1]]||'Dükkân';labels.set(h[0],name);h[0]=name}
  d.shops.forEach((h,i)=>{labels.set(h[0],shops[i]);h[0]=shops[i]})
  for(const h of d.labels) h[1]=labels.get(h[1])||'Dükkân'
  d.stops.forEach((h,i)=>{if(h[3])h[3]='Durak '+(i+1)})
  return d
}