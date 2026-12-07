/**
 * Towns and popular neighbourhoods with their region, for instant address suggestions (no network).
 * Format: "Place|City|Region|Lat|Lon". City is the delivery city shown to the customer; coordinates
 * (approximate centre of the place) price delivery by distance.
 */
const RAW = `
Accra|Accra|Greater Accra|5.5560|-0.2000
East Legon|Accra|Greater Accra|5.6357|-0.1618
Airport Residential|Accra|Greater Accra|5.6040|-0.1790
Cantonments|Accra|Greater Accra|5.5770|-0.1700
Osu|Accra|Greater Accra|5.5560|-0.1820
Labone|Accra|Greater Accra|5.5640|-0.1690
Labadi|Accra|Greater Accra|5.5600|-0.1450
Teshie|Accra|Greater Accra|5.5830|-0.1050
Nungua|Accra|Greater Accra|5.6010|-0.0770
Spintex|Accra|Greater Accra|5.6300|-0.1000
Madina|Accra|Greater Accra|5.6680|-0.1650
Adenta|Accra|Greater Accra|5.7080|-0.1550
Legon|Accra|Greater Accra|5.6510|-0.1870
Haatso|Accra|Greater Accra|5.6700|-0.2000
Dome|Accra|Greater Accra|5.6500|-0.2350
Taifa|Accra|Greater Accra|5.6600|-0.2500
Achimota|Accra|Greater Accra|5.6150|-0.2280
Lapaz|Accra|Greater Accra|5.6060|-0.2500
Dansoman|Accra|Greater Accra|5.5400|-0.2700
Kaneshie|Accra|Greater Accra|5.5650|-0.2350
Mamprobi|Accra|Greater Accra|5.5370|-0.2410
Korle Bu|Accra|Greater Accra|5.5370|-0.2280
Adabraka|Accra|Greater Accra|5.5620|-0.2080
Asylum Down|Accra|Greater Accra|5.5680|-0.2030
Ridge|Accra|Greater Accra|5.5650|-0.1950
Roman Ridge|Accra|Greater Accra|5.5980|-0.1940
Dzorwulu|Accra|Greater Accra|5.6100|-0.2000
Abelemkpe|Accra|Greater Accra|5.6070|-0.2100
North Kaneshie|Accra|Greater Accra|5.5800|-0.2400
Kokomlemle|Accra|Greater Accra|5.5760|-0.2050
Tesano|Accra|Greater Accra|5.5980|-0.2240
Abeka|Accra|Greater Accra|5.5950|-0.2350
Kwashieman|Accra|Greater Accra|5.5900|-0.2650
Odorkor|Accra|Greater Accra|5.5750|-0.2700
McCarthy Hill|Accra|Greater Accra|5.5600|-0.3000
Weija|Accra|Greater Accra|5.5600|-0.3350
Kasoa|Kasoa|Central|5.5340|-0.4170
Ashaiman|Tema|Greater Accra|5.6950|-0.0300
Tema|Tema|Greater Accra|5.6700|-0.0170
Community 25|Tema|Greater Accra|5.7300|0.0100
Sakumono|Tema|Greater Accra|5.6250|-0.0450
Lashibi|Tema|Greater Accra|5.6450|-0.0400
Kpone|Tema|Greater Accra|5.6900|0.0570
Dodowa|Dodowa|Greater Accra|5.8830|-0.1000
Amasaman|Amasaman|Greater Accra|5.7020|-0.3000
Pokuase|Accra|Greater Accra|5.6850|-0.2850
Oyarifa|Accra|Greater Accra|5.7550|-0.1700
Ada|Ada|Greater Accra|5.7800|0.6300
Kumasi|Kumasi|Ashanti|6.6885|-1.6244
Adum|Kumasi|Ashanti|6.6930|-1.6250
Bantama|Kumasi|Ashanti|6.7050|-1.6350
Asokwa|Kumasi|Ashanti|6.6650|-1.6050
Ahodwo|Kumasi|Ashanti|6.6600|-1.6250
Nhyiaeso|Kumasi|Ashanti|6.6750|-1.6350
Suame|Kumasi|Ashanti|6.7200|-1.6250
Tafo|Kumasi|Ashanti|6.7350|-1.6100
Asafo|Kumasi|Ashanti|6.6880|-1.6150
Ayeduase|Kumasi|Ashanti|6.6700|-1.5600
KNUST|Kumasi|Ashanti|6.6750|-1.5700
Ejisu|Ejisu|Ashanti|6.7250|-1.4700
Obuasi|Obuasi|Ashanti|6.2000|-1.6670
Konongo|Konongo|Ashanti|6.6170|-1.2170
Mampong|Mampong|Ashanti|7.0630|-1.4000
Takoradi|Takoradi|Western|4.8990|-1.7600
Sekondi|Sekondi|Western|4.9430|-1.7040
Anaji|Takoradi|Western|4.9200|-1.7800
Tarkwa|Tarkwa|Western|5.3000|-1.9900
Axim|Axim|Western|4.8670|-2.2400
Sefwi Wiawso|Sefwi Wiawso|Western North|6.2100|-2.4900
Bibiani|Bibiani|Western North|6.4630|-2.3200
Cape Coast|Cape Coast|Central|5.1050|-1.2470
Elmina|Elmina|Central|5.0850|-1.3500
Winneba|Winneba|Central|5.3500|-0.6250
Mankessim|Mankessim|Central|5.2700|-1.0150
Swedru|Agona Swedru|Central|5.5340|-0.7000
Koforidua|Koforidua|Eastern|6.0940|-0.2590
Nkawkaw|Nkawkaw|Eastern|6.5500|-0.7660
Akosombo|Akosombo|Eastern|6.2950|0.0550
Aburi|Aburi|Eastern|5.8480|-0.1750
Nsawam|Nsawam|Eastern|5.8080|-0.3500
Somanya|Somanya|Eastern|6.1050|-0.0150
Ho|Ho|Volta|6.6000|0.4700
Hohoe|Hohoe|Volta|7.1500|0.4700
Keta|Keta|Volta|5.9180|0.9890
Aflao|Aflao|Volta|6.1170|1.1940
Sogakope|Sogakope|Volta|6.0000|0.6000
Dambai|Dambai|Oti|8.0700|0.1800
Nkwanta|Nkwanta|Oti|8.2600|0.5200
Sunyani|Sunyani|Bono|7.3390|-2.3260
Berekum|Berekum|Bono|7.4530|-2.5840
Dormaa Ahenkro|Dormaa Ahenkro|Bono|7.2830|-2.8670
Techiman|Techiman|Bono East|7.5900|-1.9400
Kintampo|Kintampo|Bono East|8.0560|-1.7300
Goaso|Goaso|Ahafo|6.8030|-2.5170
Tamale|Tamale|Northern|9.4030|-0.8420
Yendi|Yendi|Northern|9.4450|-0.0090
Savelugu|Savelugu|Northern|9.6240|-0.8250
Damongo|Damongo|Savannah|9.0830|-1.8170
Bole|Bole|Savannah|9.0300|-2.4900
Nalerigu|Nalerigu|North East|10.5270|-0.3690
Walewale|Walewale|North East|10.3500|-0.8000
Bolgatanga|Bolgatanga|Upper East|10.7860|-0.8510
Navrongo|Navrongo|Upper East|10.8950|-1.0920
Bawku|Bawku|Upper East|11.0600|-0.2400
Wa|Wa|Upper West|10.0600|-2.5000
Tumu|Tumu|Upper West|10.8800|-1.9800
`;

export type GhanaPlace = { place: string; city: string; region: string; lat: number; lon: number };

export const GHANA_PLACES: GhanaPlace[] = RAW.trim().split("\n").map((l) => {
  const [place, city, region, lat, lon] = l.split("|");
  return { place: place!, city: city!, region: region!, lat: Number(lat), lon: Number(lon) };
});
