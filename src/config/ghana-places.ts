/**
 * Towns and popular neighbourhoods with their region, for instant address suggestions (no network).
 * Format: "Place|City|Region". City is the delivery city shown to the customer.
 */
const RAW = `
Accra|Accra|Greater Accra
East Legon|Accra|Greater Accra
Airport Residential|Accra|Greater Accra
Cantonments|Accra|Greater Accra
Osu|Accra|Greater Accra
Labone|Accra|Greater Accra
Labadi|Accra|Greater Accra
Teshie|Accra|Greater Accra
Nungua|Accra|Greater Accra
Spintex|Accra|Greater Accra
Madina|Accra|Greater Accra
Adenta|Accra|Greater Accra
Legon|Accra|Greater Accra
Haatso|Accra|Greater Accra
Dome|Accra|Greater Accra
Taifa|Accra|Greater Accra
Achimota|Accra|Greater Accra
Lapaz|Accra|Greater Accra
Dansoman|Accra|Greater Accra
Kaneshie|Accra|Greater Accra
Mamprobi|Accra|Greater Accra
Korle Bu|Accra|Greater Accra
Adabraka|Accra|Greater Accra
Asylum Down|Accra|Greater Accra
Ridge|Accra|Greater Accra
Roman Ridge|Accra|Greater Accra
Dzorwulu|Accra|Greater Accra
Abelemkpe|Accra|Greater Accra
North Kaneshie|Accra|Greater Accra
Kokomlemle|Accra|Greater Accra
Tesano|Accra|Greater Accra
Abeka|Accra|Greater Accra
Kwashieman|Accra|Greater Accra
Odorkor|Accra|Greater Accra
McCarthy Hill|Accra|Greater Accra
Weija|Accra|Greater Accra
Kasoa|Kasoa|Central
Ashaiman|Tema|Greater Accra
Tema|Tema|Greater Accra
Community 25|Tema|Greater Accra
Sakumono|Tema|Greater Accra
Lashibi|Tema|Greater Accra
Kpone|Tema|Greater Accra
Dodowa|Dodowa|Greater Accra
Amasaman|Amasaman|Greater Accra
Pokuase|Accra|Greater Accra
Oyarifa|Accra|Greater Accra
Ada|Ada|Greater Accra
Kumasi|Kumasi|Ashanti
Adum|Kumasi|Ashanti
Bantama|Kumasi|Ashanti
Asokwa|Kumasi|Ashanti
Ahodwo|Kumasi|Ashanti
Nhyiaeso|Kumasi|Ashanti
Suame|Kumasi|Ashanti
Tafo|Kumasi|Ashanti
Asafo|Kumasi|Ashanti
Ayeduase|Kumasi|Ashanti
KNUST|Kumasi|Ashanti
Ejisu|Ejisu|Ashanti
Obuasi|Obuasi|Ashanti
Konongo|Konongo|Ashanti
Mampong|Mampong|Ashanti
Takoradi|Takoradi|Western
Sekondi|Sekondi|Western
Anaji|Takoradi|Western
Tarkwa|Tarkwa|Western
Axim|Axim|Western
Sefwi Wiawso|Sefwi Wiawso|Western North
Bibiani|Bibiani|Western North
Cape Coast|Cape Coast|Central
Elmina|Elmina|Central
Winneba|Winneba|Central
Mankessim|Mankessim|Central
Swedru|Agona Swedru|Central
Koforidua|Koforidua|Eastern
Nkawkaw|Nkawkaw|Eastern
Akosombo|Akosombo|Eastern
Aburi|Aburi|Eastern
Nsawam|Nsawam|Eastern
Somanya|Somanya|Eastern
Ho|Ho|Volta
Hohoe|Hohoe|Volta
Keta|Keta|Volta
Aflao|Aflao|Volta
Sogakope|Sogakope|Volta
Dambai|Dambai|Oti
Nkwanta|Nkwanta|Oti
Sunyani|Sunyani|Bono
Berekum|Berekum|Bono
Dormaa Ahenkro|Dormaa Ahenkro|Bono
Techiman|Techiman|Bono East
Kintampo|Kintampo|Bono East
Goaso|Goaso|Ahafo
Tamale|Tamale|Northern
Yendi|Yendi|Northern
Savelugu|Savelugu|Northern
Damongo|Damongo|Savannah
Bole|Bole|Savannah
Nalerigu|Nalerigu|North East
Walewale|Walewale|North East
Bolgatanga|Bolgatanga|Upper East
Navrongo|Navrongo|Upper East
Bawku|Bawku|Upper East
Wa|Wa|Upper West
Tumu|Tumu|Upper West
`;

export type GhanaPlace = { place: string; city: string; region: string };

export const GHANA_PLACES: GhanaPlace[] = RAW.trim().split("\n").map((l) => {
  const [place, city, region] = l.split("|");
  return { place: place!, city: city!, region: region! };
});
