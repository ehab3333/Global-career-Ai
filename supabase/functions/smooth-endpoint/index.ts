import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const clean = (value: unknown, max = 300): string =>
  String(value ?? "").trim().slice(0, max);

const arr = (value: unknown): string[] => {
  const label = (item: unknown): string => {
    if (item == null) return "";
    if (typeof item === "object") {
      const obj = item as Record<string, unknown>;
      return clean(obj.label ?? obj.name ?? obj.value ?? obj.title ?? obj.text ?? "", 100);
    }
    return clean(item, 100);
  };
  return Array.isArray(value)
    ? [...new Set(value.map(label).filter(Boolean))]
    : value
    ? [label(value)].filter(Boolean)
    : [];
};

const dateOrNull = (value: unknown): string | null => {
  if (value == null || value === "") return null;
  const raw = String(value).trim();
  if (!raw) return null;
  let d: Date;
  // Public job APIs frequently publish Unix seconds, while others use
  // milliseconds or ISO strings. Normalize all three before freshness checks.
  if (typeof value === "number" || /^\d{10,13}$/.test(raw)) {
    const epoch = Number(raw);
    d = new Date(epoch < 1e12 ? epoch * 1000 : epoch);
  } else {
    d = new Date(raw);
  }
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const countryAliases: Record<string, string> = {
  "usa": "USA",
  "united states": "USA",
  "united states of america": "USA",
  "us": "USA",
  "uk": "UK",
  "united kingdom": "UK",
  "great britain": "UK",
  "deutschland": "Germany",
  "germany": "Germany",
  "canada": "Canada",
  "brazil": "Brazil",
  "argentina": "Argentina",
  "australia": "Australia",
  "austria": "Austria",
  "belgium": "Belgium",
  "china": "China",
  "japan": "Japan",
  "mexico": "Mexico",
  "netherlands": "Netherlands",
  "romania": "Romania",
  "singapore": "Singapore",
  "south korea": "South Korea",
  "sweden": "Sweden",
  "thailand": "Thailand",
  "ireland": "Ireland",
  "france": "France",
  "spain": "Spain",
  "italy": "Italy",
  "portugal": "Portugal",
  "poland": "Poland",
  "israel": "Israel",
  "denmark": "Denmark",
  "finland": "Finland",
  "czechia": "Czechia",
  "croatia": "Croatia",
  "estonia": "Estonia",
  "switzerland": "Switzerland",
  "uae": "UAE",
  "hong kong": "Hong Kong",
  "nederland": "Netherlands",
  "the netherlands": "Netherlands",
  "schweiz": "Switzerland",
  "suisse": "Switzerland",
  "türkiye": "Turkey",
  "turkiye": "Turkey",
  "turkey": "Turkey",
  "philippines": "Philippines",
  "bulgaria": "Bulgaria",
  "greece": "Greece",
  "new zealand": "New Zealand",
  "south africa": "South Africa",
  "egypt": "Egypt",
  "india": "India",
  "indonesia": "Indonesia",
  "malaysia": "Malaysia",
  "vietnam": "Vietnam",
  "norway": "Norway",
  "luxembourg": "Luxembourg",
  "iceland": "Iceland",
  "ukraine": "Ukraine",
  "czech republic": "Czechia",
  "slovakia": "Slovakia",
  "slovenia": "Slovenia",
  "hungary": "Hungary",
  "latvia": "Latvia",
  "lithuania": "Lithuania",
  "serbia": "Serbia",
  "cyprus": "Cyprus",
  "malta": "Malta",
  "qatar": "Qatar",
  "saudi arabia": "Saudi Arabia",
  "jordan": "Jordan",
  "pakistan": "Pakistan",
  "bangladesh": "Bangladesh",
  "nigeria": "Nigeria",
  "kenya": "Kenya",
  "morocco": "Morocco",
  "tunisia": "Tunisia",
  "colombia": "Colombia",
  "chile": "Chile",
  "peru": "Peru",
  "uruguay": "Uruguay",
  "ecuador": "Ecuador",
  "costa rica": "Costa Rica",
  "panama": "Panama",
  "dominican republic": "Dominican Republic",
  "taiwan": "Taiwan",
  "gb": "UK",
};

// Extend the canonical country map so filters and inferred locations work across
// the full country list, not only the countries previously hard-coded here.
const canonicalCountryNames = ["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Republic of the Congo","Democratic Republic of the Congo","Côte d'Ivoire","Costa Rica","Croatia","Cuba","Cyprus","Czechia","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"];
for (const name of canonicalCountryNames) {
  countryAliases[normalizeSearchText(name)] = name;
}
Object.assign(countryAliases, {
  "united states of america": "USA",
  "us": "USA",
  "u.s.": "USA",
  "united states": "USA",
  "u s": "USA",
  "uk": "UK",
  "united kingdom": "UK",
  "great britain": "UK",
  "britain": "UK",
  "england": "UK",
  "scotland": "UK",
  "wales": "UK",
  "northern ireland": "UK",
  "uae": "United Arab Emirates",
  "emirates": "United Arab Emirates",
  "deutschland": "Germany",
  "nederland": "Netherlands",
  "the netherlands": "Netherlands",
  "schweiz": "Switzerland",
  "suisse": "Switzerland",
  "österreich": "Austria",
  "osterreich": "Austria",
  "españa": "Spain",
  "espana": "Spain",
  "日本": "Japan",
  "中国": "China",
  "대한민국": "South Korea",
  "한국": "South Korea",
  " مصر": "Egypt",
  "turkiye": "Turkey",
  "türkiye": "Turkey",
  "czech republic": "Czechia",
  "republic of korea": "South Korea",
  "russian federation": "Russia",
  "viet nam": "Vietnam",
  "ivory coast": "Côte d'Ivoire",
  "cote d ivoire": "Côte d'Ivoire",
  "congo": "Republic of the Congo",
  "dr congo": "Democratic Republic of the Congo",
  "drc": "Democratic Republic of the Congo",
  "de": "Germany", "fr": "France", "gb": "UK", "nl": "Netherlands",
  "ae": "United Arab Emirates", "eg": "Egypt", "sa": "Saudi Arabia",
  "qa": "Qatar", "kw": "Kuwait", "bh": "Bahrain", "om": "Oman",
  "jo": "Jordan", "lb": "Lebanon", "iq": "Iraq", "tr": "Turkey",
  "gr": "Greece", "it": "Italy", "es": "Spain", "pt": "Portugal",
  "pl": "Poland", "cz": "Czechia", "sk": "Slovakia", "hu": "Hungary",
  "ro": "Romania", "bg": "Bulgaria", "hr": "Croatia", "si": "Slovenia",
  "se": "Sweden", "no": "Norway", "dk": "Denmark", "fi": "Finland",
  "is": "Iceland", "ie": "Ireland", "be": "Belgium", "ch": "Switzerland",
  "at": "Austria", "lu": "Luxembourg", "ee": "Estonia", "lv": "Latvia",
  "lt": "Lithuania", "ua": "Ukraine", "il": "Israel", "jp": "Japan",
  "cn": "China", "kr": "South Korea", "sg": "Singapore", "my": "Malaysia",
  "id": "Indonesia", "th": "Thailand", "vn": "Vietnam", "ph": "Philippines",
  "nz": "New Zealand", "za": "South Africa", "ng": "Nigeria", "ke": "Kenya",
  "ma": "Morocco", "tn": "Tunisia", "br": "Brazil", "ar": "Argentina",
  "cl": "Chile", "co": "Colombia", "pe": "Peru", "mx": "Mexico",
  "cr": "Costa Rica", "pa": "Panama", "do": "Dominican Republic",
  "jm": "Jamaica", "gh": "Ghana", "tz": "Tanzania", "ug": "Uganda",
  "et": "Ethiopia", "pk": "Pakistan", "bd": "Bangladesh", "lk": "Sri Lanka",
  "np": "Nepal", "kz": "Kazakhstan", "uz": "Uzbekistan", "az": "Azerbaijan",
  "am": "Armenia", "af": "Afghanistan"
});

const cityCountries: Record<string, string> = {
  "paris": "France",
  "amsterdam": "Netherlands",
  "schiphol-rijk": "Netherlands",
  "rotterdam": "Netherlands",
  "leiden": "Netherlands",
  "hilversum": "Netherlands",
  "zurich": "Switzerland",
  "zürich": "Switzerland",
  "bern": "Switzerland",
  "lausanne": "Switzerland",
  "hamburg": "Germany",
  "munich, bavaria": "Germany",
  "düsseldorf": "Germany",
  "duesseldorf": "Germany",
  "ostfildern": "Germany",
  "leipzig": "Germany",
  "karlsruhe": "Germany",
  "bordeaux": "France",
  "rennes": "France",
  "groningen": "Netherlands",
  "best": "Netherlands",
  "bremen": "Germany",
  "frankfurt": "Germany",
  "essen": "Germany",
  "aachen": "Germany",
  "rostock": "Germany",
  "norderstedt": "Germany",
  "giessen": "Germany",
  "memmingen": "Germany",
  "magdeburg": "Germany",
  "luenen": "Germany",
  "lünen": "Germany",
  "bad salzuflen": "Germany",
  "strasbourg": "France",
  "niort": "France",
  "anglet": "France",
  "zug": "Switzerland",
  "nyon": "Switzerland",
  "chur": "Switzerland",
  "oensingen": "Switzerland",
  "fehraltorf": "Switzerland",
  "basel": "Switzerland",
  "geneva": "Switzerland",
  "genève": "Switzerland",
  "cardiff": "UK",
  "london": "UK",
  "edinburgh": "UK",
  "glasgow": "UK",
  "oxford": "UK",
  "leeds": "UK",
  "birmingham": "UK",
  "liverpool": "UK",
  "brussels": "Belgium",
  "antwerp": "Belgium",
  "vienna": "Austria",
  "copenhagen": "Denmark",
  "stockholm": "Sweden",
  "oslo": "Norway",
  "helsinki": "Finland",
  "dublin": "Ireland",
  "madrid": "Spain",
  "barcelona": "Spain",
  "rome": "Italy",
  "milan": "Italy",
  "lisbon": "Portugal",
  "warsaw": "Poland",
  "prague": "Czechia",
  "budapest": "Hungary",
  "bucharest": "Romania",
  "athens": "Greece",
  "istanbul": "Turkey",
  "dubai": "United Arab Emirates",
  "abu dhabi": "United Arab Emirates",
  "doha": "Qatar",
  "riyadh": "Saudi Arabia",
  "jeddah": "Saudi Arabia",
  "cairo": "Egypt",
  "alexandria": "Egypt",
  "toronto": "Canada",
  "vancouver": "Canada",
  "montreal": "Canada",
  "new york": "USA",
  "san francisco": "USA",
  "seattle": "USA",
  "chicago": "USA",
  "austin": "USA",
  "boston": "USA",
  "los angeles": "USA",
  "sydney": "Australia",
  "melbourne": "Australia",
  "auckland": "New Zealand",
  "tokyo": "Japan",
  "singapore": "Singapore",
  "hong kong": "Hong Kong",
  "bangalore": "India",
  "bengaluru": "India",
  "mumbai": "India",
  "delhi": "India",
  "lagos": "Nigeria",
  "nairobi": "Kenya",
  "cape town": "South Africa",
  "johannesburg": "South Africa",
  "alkmaar": "Netherlands",
  "bielefeld": "Germany",
  "hockenheim": "Germany",
  "aschaffenburg": "Germany",
  "bad oldesloe": "Germany",
  "darmstadt": "Germany",
  "dortmund": "Germany",
  "dresden": "Germany",
  "erfurt": "Germany",
  "ettlingen": "Germany",
  "jena": "Germany",
  "jülich": "Germany",
  "juelich": "Germany",
  "kamp lintfort": "Germany",
  "kriftel": "Germany",
  "remlingen": "Germany",
  "rothenburg": "Germany",
  "sauerlach": "Germany",
  "seligenstadt": "Germany",
  "velbert": "Germany",
  "wessling": "Germany",
  "weßling": "Germany",
  "dübendorf": "Switzerland",
  "dubendorf": "Switzerland",
  "kreuzlingen": "Switzerland",
  "kriens": "Switzerland",
  "kuesnacht": "Switzerland",
  "küsnacht": "Switzerland",
  "rotkreuz": "Switzerland",
  "saint-sulpice": "Switzerland",
  "st gallen": "Switzerland",
  "stallikon": "Switzerland",
  "wettingen": "Switzerland",
  "clermont ferrand": "France",
  "lannion": "France",
  "vaires sur marne": "France",
  "hendon": "UK",
  "tipton": "UK",
  "west yorkshire": "UK",
  "helsa": "Germany",
  "provo": "USA",
  "salt lake city": "USA",
  "san isidro lima province": "Peru",
  "lima province": "Peru",
  "toulouse": "France",
  "lille": "France",
  "nantes": "France",
  "manchester": "UK",
  "bristol": "UK",
  "berlin": "Germany",
  "berlin, berlin": "Germany",
  "bonn": "Germany",
  "cologne": "Germany",
  "dorsten": "Germany",
  "erkelenz": "Germany",
  "föhren": "Germany",
  "frankfurt am main": "Germany",
  "gilching": "Germany",
  "gilching, bayern, germany": "Germany",
  "hanover": "Germany",
  "heidelberg": "Germany",
  "heidelberg, baden-württemberg, deutschland": "Germany",
  "mainz": "Germany",
  "münchen": "Germany",
  "munich": "Germany",
  "munich, bayern, germany": "Germany",
  "oberkochen": "Germany",
  "sie​​gen": "Germany",
  "sie­gen": "Germany",
  "stuttgart": "Germany",
  "chelmsford": "UK",
};

function normalizeCountry(value: string): string {
  const normalized = normalizeSearchText(value);
  return countryAliases[normalized] ?? "";
}

function inferCountry(location: string, explicitCountry = ""): string | null {
  const value = [clean(location, 250), clean(explicitCountry, 100)]
    .filter(Boolean).join(", ");
  if (!value) return null;

  // A role advertised across a region and one named country is still multi-region.
  // Keep the country unset rather than mislabeling the whole listing as one country.
  const regionCheck = normalizeSearchText(value).replace(/\\bsouth africa\\b/g, " ");
  if (/\\b(europe|emea|latam|apac|latin america|north america|south america|asia pacific|asia|middle east|africa|worldwide|anywhere|global|multiple countries|multiple locations|various locations)\\b/.test(regionCheck)) {
    return null;
  }

  const normalizeLocationPart = (part: string) => normalizeSearchText(part)
    .replace(/[()]/g, " ")
    .replace(/\b(office|hq|headquarters|hybrid|remote|homeoffice|home office|work from home)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const countries = new Set<string>();
  const parts = value.split(/[,;|/]/).map(normalizeLocationPart).filter(Boolean);
  const aliases = Object.keys(countryAliases).sort((a, b) => b.length - a.length);

  for (const part of parts) {
    const exact = normalizeCountry(part);
    if (exact) {
      countries.add(exact);
      continue;
    }

    const cityEntry = Object.entries(cityCountries)
      .sort(([a], [b]) => b.length - a.length)
      .find(([city]) => {
        const normalizedCity = normalizeLocationPart(city);
        return normalizedCity === part ||
          part.startsWith(normalizedCity + " ") ||
          part.endsWith(" " + normalizedCity);
      });
    if (cityEntry) {
      countries.add(cityEntry[1]);
      continue;
    }

    // Recognize a full country name embedded in a location such as "Hybrid London, GB".
    const embedded = aliases.find(alias =>
      part === alias || part.startsWith(alias + " ") || part.endsWith(" " + alias)
    );
    if (embedded) countries.add(countryAliases[embedded]);
  }

  // Never guess a single country from regional or multi-country remote listings.
  return countries.size === 1 ? [...countries][0] : null;
}

function isRemoteJob(job: any): boolean {
  const location = clean(job.location, 200).toLowerCase();
  const title = clean(job.title, 250).toLowerCase();

  if (job.source === "Jobicy") return true;
  if (job.remote === true) return true;
  // Several remote-first feeds use "Worldwide" or "Global" as the
  // eligibility location instead of the literal word "Remote".
  if (/\b(worldwide|global|globally)\b/i.test(location)) return true;

  if (
    /(^|[^a-z])remote([^a-z]|$)|anywhere|home[- ]based|homeoffice|home office|work from home|fully remote|remote[- ]first|remote job|poste à distance|télétravail|travail à distance/i
      .test(`${title} ${location}`)
  ) {
    return true;
  }

  return false;
}

function normalizeSearchText(value: unknown): string {
  return String(value ?? "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function keywordRoleAliases(keyword: string, department = ""): string[] {
  const q = normalizeSearchText(keyword);
  const d = normalizeSearchText(department);
  const isTherapist = /\b(therapist|therapy|therapeut(?:e|in|en)?|therapeute|terapeuta|physiotherapeut(?:in)?|masseur|masseuse|masseurin)\b/.test(q) ||
    /\bspa therapeut(?:in)?\b/.test(q) ||
    /(معالج|معالجة|علاج طبيعي|مدلك|مدلكة)/.test(q);
  const explicitMental = /\b(mental health|psychotherap|psycholog|counsel|behavioral health|behavioural health)\b/.test(q) ||
    /\b(mental|behavioral|behavioural)\b/.test(d);
  const therapistFamilies: Record<string, string[]> = {
    spa: ["spa therapist","spa therapy","spa practitioner","spa therapeut","spa therapeutin","masseur","masseuse","masseurin","massage therapist","massage therapy","wellness therapist","hydrotherapist","beauty therapist","body therapist","bodywork therapist","masajista","terapeuta de spa","masajista profesional","مدلك","مدلكة"],
    physical: ["physical therapist","physiotherapist","physiotherapy","physical therapy","physiotherapeut","physiotherapeutin","kinésithérapeute","fisioterapeuta","fisioterapista","terapeuta ocupacional","physiothérapeute","sports therapist","athletic therapist","rehabilitation therapist","rehabilitation physiotherapist","occupational therapist","hand therapist","معالج طبيعي","معالجة طبيعية","أخصائي علاج طبيعي","اخصائي علاج طبيعي"],
    recreation: ["recreational therapist","therapeutic recreation","recreation therapy","activities therapist","recreation specialist","leisure therapist","art therapist","music therapist"],
    mental: ["mental health therapist","psychotherapist","psychological therapist","counselor","counsellor","clinical psychologist","behavioral therapist","behavioural therapist"],
    all: ["massage therapist","spa therapist","physical therapist","physiotherapist","sports therapist","rehabilitation therapist","occupational therapist","speech therapist","recreational therapist","respiratory therapist","hydrotherapist","beauty therapist","wellness therapist","therapy assistant","masseur","masseuse","masseurin","spa therapeutin","physiotherapeutin","kinésithérapeute","fisioterapeuta","terapeuta","terapeuta ocupacional","masajista","fisioterapista","physiothérapeute","Physiotherapeut","Physiotherapeutin","Krankengymnast","مدلك","مدلكة","معالج طبيعي","أخصائي علاج طبيعي"]
  };
  if (isTherapist) {
    if (explicitMental) return therapistFamilies.mental;
    if (/\b(massage|spa|wellness)\b/.test(q) || /\b(massage|spa|wellness)\b/.test(d)) return therapistFamilies.spa;
    if (/\b(physical|physio|sports|rehabilitation|occupational)\b/.test(q) || /\b(physical|physio|sports|rehabilitation)\b/.test(d)) return therapistFamilies.physical;
    if (/\b(recreation|recreational|therapeutic activities)\b/.test(q) || /\b(recreation|therapeutic activities)\b/.test(d)) return therapistFamilies.recreation;
    return therapistFamilies.all;
  }
  const groups: [RegExp, string[]][] = [
    [/\b(massage therapist|massage therapy|massage practitioner|massage|masseur|masseuse|masseurin)\b/, ["massage therapist","massage therapy","massage practitioner","masseur","masseuse","masseurin","spa therapeut","spa therapeutin","massage therapist spa","spa massage therapist","body therapist","bodywork therapist","masajista","مدلك","مدلكة"]],
    [/\b(spa therapist|spa therapy|spa practitioner|spa)\b/, ["spa therapist","spa therapeut","spa therapeutin","spa therapeut/in","masseur","masseuse","masseurin","massage therapist","massage therapy","wellness therapist","hydrotherapist","beauty therapist","body therapist","bodywork therapist"]],
    [/\b(physical therapist|physiotherapist|physiotherapy|physical therapy|physiotherapeutin|physiotherapeut)\b/, ["physical therapist","physiotherapist","physiotherapy","physical therapy","physiotherapeut","physiotherapeutin","kinésithérapeute","fisioterapeuta","sports therapist","rehabilitation therapist","rehabilitation physiotherapist"]],
    [/\b(sports therapist|sports therapy|sports rehabilitation)\b/, ["sports therapist","sports therapy","sports rehabilitation","athletic therapist","rehabilitation therapist","physical therapist"]],
    [/\b(rehabilitation therapist|rehabilitation therapy|rehabilitation)\b/, ["rehabilitation therapist","rehabilitation therapy","rehabilitation specialist","physical therapist","physiotherapist","occupational therapist"]],
    [/\b(occupational therapist|occupational therapy)\b/, ["occupational therapist","occupational therapy","occupational therapy assistant"]],
    [/\b(recreational therapist|therapeutic recreation|recreation therapy)\b/, ["recreational therapist","therapeutic recreation","recreation therapy","activities therapist","recreation specialist"]],
    [/\b(therapist|therapy)\b/, ["massage therapist","spa therapist","physical therapist","physiotherapist","sports therapist","rehabilitation therapist","occupational therapist","speech therapist","recreational therapist","hydrotherapist","beauty therapist","wellness therapist","therapy assistant"]],
    [/\b(laboratory|medical laboratory|lab technician|medical technologist)\b/, ["medical laboratory","medical laboratory scientist","medical laboratory technician","lab technician","medical technologist","clinical laboratory scientist"]],
    [/\b(nurse|nursing)\b/, ["nurse","nursing","registered nurse","staff nurse","nursing assistant","enfermero","enfermera","enfermeria","Pflegefachkraft","Krankenschwester","Krankenpfleger","infirmier","infirmière","infermiere","enfermeiro","ممرض","ممرضة"]],
    [/\b(physician|doctor|medical doctor)\b/, ["physician","medical doctor","doctor","general practitioner","medical specialist"]],
    [/\b(engineer|engineering)\b/, ["engineer","engineering","engineering specialist","engineering technician","ingeniero","ingeniera","ingenieria","Ingenieur","Ingenieurin","ingénieur","ingénieure","ingegnere","engenheiro","مهندس"]],
    [/\b(civil engineer|civil engineering)\b/, ["civil engineer","civil engineering","structural engineer","site engineer","construction engineer","ingeniero civil","ingeniera civil","ingeniero de obra civil","Bauingenieur","Bauingenieurin","ingénieur civil","ingegnere civile","engenheiro civil","مهندس مدني"]],
    [/\b(mechanical engineer|mechanical engineering)\b/, ["mechanical engineer","mechanical engineering","hvac engineer","maintenance engineer","ingeniero mecanico","ingeniera mecanica","Maschinenbauingenieur","Maschinenbauingenieurin","ingénieur mécanique","ingegnere meccanico","engenheiro mecânico","مهندس ميكانيكا"]],
    [/\b(electrical engineer|electrical engineering)\b/, ["electrical engineer","electrical engineering","electronic engineer","power systems engineer","ingeniero electrico","ingeniera electrica","Elektroingenieur","Elektroingenieurin","ingénieur électricien","ingegnere elettrico","engenheiro eletricista","مهندس كهرباء"]],
    [/\b(architect|architecture)\b/, ["architect","architecture","architectural designer","bim architect","arquitecto","arquitecta","Architekt","Architektin","architecte","architetto","arquiteto","مهندس معماري"]],
    [/\b(hotel manager|hospitality|hotel operations)\b/, ["hotel manager","hospitality manager","hotel operations manager","resort manager","guest services manager","gerente de hotel","director de hotel","Hoteldirektor","Hotelmanager","directeur d'hôtel","مدير فندق"]],
    [/\b(spa manager|spa director)\b/, ["spa manager","spa director","spa operations manager","wellness manager","spa supervisor"]],
    [/\b(product manager|product management|product owner|product lead)\b/, ["product manager", "product management", "product owner", "product lead","gerente de producto","responsable de producto","Produktmanager","Produktmanagerin","chef de produit","responsable produit","responsabile di prodotto","gerente de produto","مدير منتج"]],
    [/\b(software engineer|software developer|software development)\b/, ["software engineer", "software developer", "software development","ingeniero de software","desarrollador de software","programador","Softwareentwickler","Softwareentwicklerin","développeur logiciel","ingénieur logiciel","sviluppatore software","desenvolvedor de software","engenheiro de software","مهندس برمجيات","مطور برمجيات"]],
    [/\b(front end|frontend developer|frontend engineer)\b/, ["frontend", "front end", "front end developer", "frontend developer", "frontend engineer"]],
    [/\b(back end|backend developer|backend engineer)\b/, ["backend", "back end", "back end developer", "backend developer", "backend engineer"]],
    [/\b(data analyst|data analysis)\b/, ["data analyst", "data analysis", "business data analyst"]],
    [/\b(data scientist|data science)\b/, ["data scientist", "data science"]],
    [/\b(project manager|project management)\b/, ["project manager", "project management", "project lead","jefe de proyecto","gestor de proyectos","Projektmanager","Projektleiter","chef de projet","responsable de projet","responsabile di progetto","gerente de projetos","مدير مشروع"]],
    [/\b(operations manager|operations management)\b/, ["operations manager", "operations management", "operations lead"]],
    [/\b(marketing manager|digital marketing)\b/, ["marketing manager", "digital marketing", "marketing specialist"]],
    [/\b(customer success|client success)\b/, ["customer success", "client success"]],
    [/\b(customer service|customer support)\b/, ["customer service", "customer support", "customer care"]],
    [/\b(hotel manager|hospitality manager)\b/, ["hotel manager", "hospitality manager", "hotel operations manager"]],
    [/\b(accountant|accounting)\b/, ["accountant", "accounting", "financial accountant","contable","contador","contadora","contabilidad","Buchhalter","Buchhalterin","comptable","contabile","contador","محاسب"]],
    [/\b(physical therapist|physiotherapist|physiotherapy)\b/, ["physical therapist", "physiotherapist", "physiotherapy"]],
    [/\b(human resources|hr manager|people operations)\b/, ["human resources", "hr manager", "people operations"]],
    [/\b(recreation|leisure|activities manager|guest activities|sports and recreation|sports coaching|spa and recreation|wellness manager|entertainment manager|animation manager)\b/, [
      "recreation", "recreation manager", "recreation supervisor", "recreation director", "director of recreation",
      "leisure", "leisure manager", "leisure supervisor", "leisure director",
      "activities manager", "activity manager", "guest activities manager", "guest activity manager",
      "sports recreation manager", "sports and recreation manager", "sports and recreation director", "sports coaching",
      "spa recreation manager", "spa and recreation manager", "spa and recreation supervisor",
      "wellness manager", "wellness and recreation manager", "entertainment manager",
      "hotel entertainment manager", "animation manager", "recreation coordinator",
      "leisure coordinator", "activities coordinator"
    ]],
    [/\b(hospitality|hotel operations|guest services)\b/, [
      "hospitality", "hospitality manager", "hotel operations manager", "hotel manager",
      "guest services manager", "guest relations manager", "front office manager",
      "rooms division manager", "resort manager"
    ]],
    [/\b(spa manager|spa management)\b/, ["spa manager", "spa management", "spa director", "spa operations manager", "wellness manager"]],
  ];
  // Prefer the most specific matching occupation family. Generic patterns
  // such as "engineer" must not shadow "software engineer", "civil engineer",
  // "mechanical engineer", or other specialized roles.
  const matchingGroups = groups
    .filter(([pattern]) => pattern.test(q))
    .sort((a, b) => b[0].source.length - a[0].source.length);
  if (matchingGroups.length) {
    return matchingGroups[0][1]
      .map(alias => normalizeSearchText(alias))
      .sort((a, b) => b.length - a.length);
  }
  return [];
}
async function fetchJobicyJobs(keyword: string, country: string): Promise<any> {
  const url = new URL("https://jobicy.com/api/jobs");
  url.searchParams.set("count", "100");
  url.searchParams.set("tag", jobicySearchTag(keyword));
  const requested = normalizeSearchText(country);
  const remoteOnly = ["remote", "remote work", "worldwide", "anywhere", "global"].includes(requested);
  if (remoteOnly) {
    url.searchParams.set("geo", "anywhere");
  } else if (country) {
    // Jobicy changes its supported geo slugs. Resolve the current taxonomy
    // instead of guessing a slug (unsupported values produce HTTP 400).
    try {
      const taxonomy = await fetchJson("https://jobicy.com/api/jobs?get=locations");
      const locations = Array.isArray(taxonomy?.locations) ? taxonomy.locations : [];
      const target = normalizeSearchText(country);
      const aliases: Record<string, string[]> = {
        "usa": ["usa", "united states", "united states of america"],
        "uk": ["uk", "united kingdom", "great britain"],
        "uae": ["uae", "united arab emirates"],
      };
      const accepted = new Set([target, ...(aliases[target] ?? [])]);
      const match = locations.find((item: any) =>
        accepted.has(normalizeSearchText(item.geoName)) ||
        accepted.has(normalizeSearchText(item.geoSlug))
      );
      if (match?.geoSlug) url.searchParams.set("geo", String(match.geoSlug));
      // If the country is not currently supported by Jobicy, leave geo unset.
      // The shared eligibility filter will still enforce the requested country.
    } catch {
      // A taxonomy outage must not turn an otherwise usable feed into HTTP 400.
    }
  }
  const first = await fetchJson(url.toString());
  const combined = Array.isArray(first?.jobs) ? [...first.jobs] : [];
  // Jobicy now uses opaque cursors for the seven-day public feed. Fetch one
  // additional page when available so popular roles/countries are not limited
  // to the newest 100 records; preserve the exact filter set and cursor.
  if (first?.nextCursor) {
    try {
      const nextUrl = new URL(url.toString());
      nextUrl.searchParams.set("cursor", String(first.nextCursor));
      const second = await fetchJson(nextUrl.toString());
      combined.push(...(Array.isArray(second?.jobs) ? second.jobs : []));
    } catch {
      // Keep the valid first page if continuation is temporarily unavailable.
    }
  }
  const unique = new Map<string, any>();
  for (const job of combined) {
    const id = String(job?.id ?? job?.url ?? "");
    if (id && !unique.has(id)) unique.set(id, job);
  }
  return { ...first, jobs: [...unique.values()] };
}

function jobicyGeoSlug(country: string): string {
  const normalized = normalizeSearchText(country);
  const aliases: Record<string, string> = {
    "uae": "united-arab-emirates",
    "united arab emirates": "united-arab-emirates",
    "usa": "usa",
    "united states": "usa",
    "united states of america": "usa",
    "uk": "uk",
    "united kingdom": "uk",
    "south korea": "south-korea",
    "new zealand": "new-zealand",
    "hong kong": "hong-kong",
  };
  return aliases[normalized] ?? normalized.replace(/\\s+/g, "-");
}

function jobicySearchTag(keyword: string): string {
  const query = normalizeSearchText(keyword);
  if (/\b(spa therapist|spa therapy|spa practitioner|wellness therapist|beauty therapist|hydrotherapist)\b/.test(query)) {
    return 'spa,wellness,massage,beauty';
  }
  if (/\b(massage therapist|massage therapy|massage practitioner)\b/.test(query)) {
    return 'massage,spa,wellness,beauty';
  }
  if (/\b(physical therapist|physiotherapist|physical therapy|physiotherapy|rehabilitation therapist|sports therapist)\b/.test(query)) {
    return 'healthcare,medical,health,fitness';
  }
  if (/\b(recreation|leisure|activities|guest activities|sports and recreation|spa and recreation|wellness manager|entertainment manager|animation manager)\b/.test(query)) {
    // Jobicy accepts comma-separated OR alternatives; search the role family,
    // not just the first word typed by the user.
    return 'recreation,leisure,activities,"spa and recreation","sports and recreation","wellness manager","entertainment manager","animation manager"';
  }
  if (/\b(hospitality|hotel operations|guest services)\b/.test(query)) {
    return 'hospitality,"hotel operations","guest services","guest relations","resort manager"';
  }
  if (/\b(spa manager|spa management)\b/.test(query)) {
    return 'spa,"spa manager","spa director","spa operations","wellness manager"';
  }
  return keyword;
}

function containsSearchPhrase(field: string, phrase: string): boolean {
  const haystack = ` ${field.trim()} `;
  const needle = ` ${phrase.trim()} `;
  return !!phrase.trim() && haystack.includes(needle);
}

function keywordRelevance(job: any, keyword: string, department = ""): number {
  const query = normalizeSearchText(keyword);
  if (!query) return 0;

  const title = normalizeSearchText(job.title);
  const tags = normalizeSearchText([...(job.tags ?? []), ...(job.type ?? [])].join(" "));
  const description = normalizeSearchText(job.description ?? "");
  const aliases = keywordRoleAliases(keyword, department).map(normalizeSearchText);
  const genericTherapist = /\b(therapist|therapy|therapeut(?:e|in|en)?|therapeute|terapeuta)\b/.test(query) ||
    /(معالج|معالجة|علاج طبيعي|مدلك|مدلكة)/.test(query);
  const mentalHealthContent = /\b(mental health|psychotherap|psycholog|counsel|behavioral health|behavioural health)\b/.test(title + " " + tags);
  const mentalHealthExplicit = /\b(mental health|psychotherap|psycholog|counsel|behavioral health|behavioural health)\b/.test(query) ||
    /\b(mental|behavioral|behavioural)\b/.test(normalizeSearchText(department));
  if (genericTherapist && mentalHealthContent && !mentalHealthExplicit) return 0;

  const recreationQuery = /\b(recreation|recreational|leisure|activities|guest activities|sports and recreation|spa and recreation|entertainment manager|animation manager)\b/.test(query);
  if (recreationQuery && /\b(recreat(?:ion|ional)|leisure|activities coordinator|activity coordinator)\b/.test(title)) return 150;

  // Exact aliases get the strongest score, but a typo must not make an
  // otherwise valid occupation disappear from the global search.
  const titleAlias = aliases.find(alias => containsSearchPhrase(title, alias));
  const tagAlias = aliases.find(alias => containsSearchPhrase(tags, alias));
  const descriptionAlias = aliases.find(alias => containsSearchPhrase(description, alias));
  // Title evidence ranks highest, then skills/tags. Description-only evidence
  // remains a low-confidence discovery signal and cannot outrank either.
  if ((titleAlias || tagAlias || descriptionAlias) &&
      !(/\b(mental health|psychotherap|psycholog|counsel|behavioral health|behavioural health)\b/.test(query)) &&
      /\b(mental health|psychotherap|psycholog|counsel|behavioral health|behavioural health)\b/.test(title + " " + tags + " " + description)) return 0;
  if (titleAlias) return 180 + Math.min(20, titleAlias.length);
  if (tagAlias) return 125 + Math.min(15, tagAlias.length);
  if (descriptionAlias) return 55 + Math.min(10, descriptionAlias.length);

  // General occupation matching applies to every profession, not only a
  // hard-coded role list. Title and tags dominate; description is low-weight fallback evidence.
  const stopWords = new Set(["a","an","and","at","for","from","in","of","on","or","the","to","with","der","die","das","und","im","mit"]);
  const terms = query.split(/\s+/).filter(term => term.length > 1 && !stopWords.has(term));
  if (!terms.length) return 0;
  const variants = (term: string): string[] => {
    const values = new Set([term]);
    const singular = term.replace(/(ies)$/, "y").replace(/(ches|shes|xes|zes|sses)$/, (m) => m.slice(0, -2)).replace(/s$/, "");
    if (singular && singular !== term && singular.length > 2) values.add(singular);
    if (/ing$/.test(term) && term.length > 7) values.add(term.slice(0, -3));
    const irregular: Record<string, string[]> = {
      nurses: ["nurse"], therapists: ["therapist"], developers: ["developer"],
      engineers: ["engineer"], analysts: ["analyst"], managers: ["manager"],
      technicians: ["technician"], designers: ["designer"], assistants: ["assistant"],
      specialists: ["specialist"], coordinators: ["coordinator"], accountants: ["accountant"],
      consultants: ["consultant"], administrators: ["administrator"], recruiters: ["recruiter"],
      operators: ["operator"], supervisors: ["supervisor"], directors: ["director"],
      physicians: ["physician"], doctors: ["doctor"], chefs: ["chef"], cooks: ["cook"],
      waitresses: ["waitress", "waiter"], waiters: ["waiter", "waitress"],
    };
    for (const value of irregular[term] ?? []) values.add(value);
    return [...values];
  };
  const oneEditAway = (a: string, b: string): boolean => {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 5) return false;
    let i = 0, j = 0, edits = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else { i++; j++; }
    }
    if (i < a.length || j < b.length) edits++;
    return edits <= 1;
  };
  const titleTokens = title.split(/\s+/).filter(Boolean);
  const tagTokens = tags.split(/\s+/).filter(Boolean);
  const descriptionTokens = description.split(/\s+/).filter(Boolean);
  const termMatches = (term: string, tokens: string[]) =>
    variants(term).some(variant => tokens.some(token =>
      token === variant ||
      // A one-character typo is only considered when the first character
      // matches. This avoids running edit-distance comparisons against every
      // unrelated title/tag token in a large global index.
      (token[0] === variant[0] && oneEditAway(variant, token))
    ));
  const titleHits = terms.filter(term => termMatches(term, titleTokens)).length;
  const tagHits = terms.filter(term => termMatches(term, tagTokens)).length;
  const descriptionHits = terms.filter(term => termMatches(term, descriptionTokens)).length;
  // Require every meaningful query term to be supported somewhere in the
  // listing. Description evidence is intentionally much weaker than title/tags.
  if (terms.some(term => !termMatches(term, titleTokens) && !termMatches(term, tagTokens) && !termMatches(term, descriptionTokens))) return 0;
  const descriptionCoverage = descriptionHits / terms.length;
  if (titleHits || tagHits) {
    const coverage = (titleHits * 2 + tagHits * 1.5 + descriptionHits * 0.35) / (terms.length * 2);
    if (coverage < (terms.length === 1 ? 0.8 : 0.65)) return 0;
    return (coverage >= 0.95 ? 80 : 40) + titleHits * 25 + tagHits * 12 +
      descriptionHits * 2 + (containsSearchPhrase(title, query) ? 50 : 0) + Math.round(coverage * 20);
  }
  if (descriptionCoverage < (terms.length === 1 ? 1 : 0.75)) return 0;
  return 18 + Math.round(descriptionCoverage * 12);

}
function countryMatch(job: any, country: string): boolean {
  const requestedCountries = String(country ?? "").split(/[;|]/).map((value) => normalizeSearchText(value)).filter(Boolean);
  if (!requestedCountries.length) return true;
  if (requestedCountries.some((requested) => ["worldwide", "anywhere", "all countries", "global"].includes(requested))) return true;
  // A provider request parameter is not proof that every returned listing
  // is eligible for the requested country. Accept unrestricted listings only
  // when the listing itself explicitly says Anywhere / Worldwide.
  const explicitLocationParts = String(job.location ?? "")
    .split(/[,;|/]/)
    .map((part: string) => normalizeSearchText(part))
    .filter(Boolean);
  if (explicitLocationParts.some((part: string) =>
    ["anywhere", "worldwide", "global", "work from anywhere", "all countries"].includes(part)
  )) return true;
  const targets = requestedCountries.map((requested) => normalizeCountry(requested) || requested);
  const targetNormalized = new Set(targets.map(normalizeSearchText));
  const actual = job.country
    ? normalizeCountry(String(job.country)) || String(job.country)
    : "";
  if (targetNormalized.has(normalizeSearchText(actual))) return true;
  // Multi-country listings can legitimately be eligible in several countries.
  // Match only explicit country names in the source location; never infer from
  // broad regions such as Europe, EMEA, or Worldwide.
  const locationParts = String(job.location ?? "")
    .split(/[,;|/]/)
    .map((part: string) => normalizeSearchText(part).replace(/\b(office|hq|headquarters)\b/g, "").trim())
    .filter(Boolean);

  return locationParts.some((part: string) => {
    const explicitCountry = normalizeCountry(part) || part;
    if (targetNormalized.has(normalizeSearchText(explicitCountry))) return true;

    // Recognize an explicitly listed city even when the source omits its country,
    // e.g. "Munich, Bavaria", "Berlin Office", or "Frankfurt".
    const knownCityCountry = Object.entries(cityCountries).find(([city]) =>
      normalizeSearchText(city) === part
    )?.[1];
    return targetNormalized.has(normalizeSearchText(knownCityCountry));
  });
}

function workModeMatch(job: any, requestedMode: string): boolean {
  const requested = normalizeSearchText(requestedMode);
  if (!requested || requested === "any work mode") return true;
  const mode = normalizeSearchText(job.work_mode ?? job.workMode ?? "");
  const details = normalizeSearchText(`${job.title ?? ""} ${job.description ?? ""} ${job.type ?? ""}`);
  const hybrid = mode.includes("hybrid") || /\bhybrid\b/.test(details);
  const remote = !hybrid && (mode.includes("remote") || job.is_remote === true ||
    /\b(remote|work from home|work from anywhere|distributed)\b/.test(details));
  const onsite = mode.includes("on site") || mode.includes("onsite") ||
    /\b(on site|onsite|office based|in office)\b/.test(details);
  if (requested === "remote") return remote;
  if (requested === "hybrid") return hybrid;
  if (requested === "on site" || requested === "onsite") return onsite && !remote && !hybrid;
  return true;
}

function experienceMatch(job: any, experience: string): boolean {
  if (!experience || experience === "Any Experience") return true;

  const level = String(job.seniority ?? "").toLowerCase();
  const content =
    `${job.title} ${job.description} ${level}`.toLowerCase();

  if (experience === "Entry Level") {
    return /entry|intern|graduate|junior|no experience/.test(content);
  }

  if (experience === "Junior") {
    return /junior|associate|entry/.test(content);
  }

  if (experience === "Mid Level") {
    return /mid|intermediate|experienced/.test(content) &&
      !/senior|lead|director|principal/.test(content);
  }

  if (experience === "Senior") {
    return /senior|lead|principal|manager|director|head/.test(content);
  }

  return true;
}

function isValidHttpUrl(value: unknown): boolean {
  try {
    const url = new URL(String(value ?? ""));
    return (url.protocol === "https:" || url.protocol === "http:") &&
      Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

// A shared gate protects the Edge worker when many providers are queried
// together. Provider-level Promise.allSettled remains isolated, while outbound
// requests are capped globally to avoid large fan-out spikes.
const MAX_CONCURRENT_SOURCE_FETCHES = 10;
const MAX_SOURCE_RESPONSE_BYTES = 8 * 1024 * 1024;
let activeSourceFetches = 0;
const sourceFetchWaiters: Array<() => void> = [];

async function withSourceFetchSlot<T>(operation: () => Promise<T>): Promise<T> {
  if (activeSourceFetches >= MAX_CONCURRENT_SOURCE_FETCHES) {
    await new Promise<void>((resolve) => sourceFetchWaiters.push(resolve));
  } else {
    activeSourceFetches++;
  }

  try {
    return await operation();
  } finally {
    const next = sourceFetchWaiters.shift();
    if (next) {
      next();
    } else {
      activeSourceFetches--;
    }
  }
}

async function readJsonWithLimit(response: Response): Promise<any> {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > MAX_SOURCE_RESPONSE_BYTES) {
    throw new Error("Source response exceeded the 8 MB safety limit");
  }

  if (!response.body) {
    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > MAX_SOURCE_RESPONSE_BYTES) {
      throw new Error("Source response exceeded the 8 MB safety limit");
    }
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Source returned invalid JSON");
    }
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_SOURCE_RESPONSE_BYTES) {
        await reader.cancel();
        throw new Error("Source response exceeded the 8 MB safety limit");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(body));
  } catch {
    throw new Error("Source returned invalid JSON");
  }
}

async function fetchText(url: string): Promise<string> {
  return await withSourceFetchSlot(async () => {
    const response = await fetch(url, {
      headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "GlobalCareerAI/1.0 (+https://global-career-ai.vercel.app)" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
    const body = await response.text();
    if (body.length > 2_000_000) throw new Error("Source response exceeded size limit");
    return body;
  });
}

function decodeAccorHtml(value: string): string {
  return value
    .replace(/&amp;/gi, "&").replace(/&nbsp;/gi, " ")
    .replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"')
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

async function fetchAccorSearch(keyword: string, country: string): Promise<any> {
  const base = new URL("https://careers.accor.com/global/en/jobs");
  base.searchParams.set("q", keyword);
  base.searchParams.set("page", "1");
  base.searchParams.set("la", "0");
  base.searchParams.set("lo", "0");
  base.searchParams.set("lr", "1");
  let firstHtml = await fetchText(base.toString());
  let countryOption = "";
  if (country && !["remote", "remote work", "worldwide", "anywhere", "global", "all countries"].includes(normalizeSearchText(country))) {
    const options = /data-option-id=['"](\d+)['"][^>]*>[\s\S]{0,700}?aria-label=['"]([^'"]+)['"]/gi;
    let match: RegExpExecArray | null;
    while ((match = options.exec(firstHtml)) !== null) {
      const label = decodeAccorHtml(match[2]);
      if (normalizeCountry(label) === normalizeCountry(country) ||
          normalizeSearchText(label) === normalizeSearchText(country)) {
        countryOption = match[1];
        break;
      }
    }
    if (countryOption) {
      base.searchParams.set("options", countryOption);
      firstHtml = await fetchText(base.toString());
    }
  }
  const pages = [firstHtml];
  // Two additional pages give a useful first-pass pool without excessive feed latency.
  for (const page of [2, 3]) {
    const pageUrl = new URL(base.toString());
    pageUrl.searchParams.set("page", String(page));
    pages.push(await fetchText(pageUrl.toString()));
  }
  return { pages, country_option_found: Boolean(countryOption), query: keyword };
}

async function fetchJson(url: string, init: RequestInit = {}): Promise<any> {
  return await withSourceFetchSlot(async () => {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...((init.headers ?? {}) as Record<string, string>),
      },
      signal: init.signal ?? AbortSignal.timeout(8000),
    });

    if (!response.ok) {
      throw new Error(`Source returned HTTP ${response.status}`);
    }

    return await readJsonWithLimit(response);
  });
}

async function fetchKarriereNRWJobs(keyword: string): Promise<any[]> {
  const q = normalizeSearchText(keyword);
  const germanTerms: Record<string, string[]> = {
    "software engineer": ["Softwareentwickler", "Software Engineer"],
    "software developer": ["Softwareentwickler", "Programmierer"],
    "project manager": ["Projektmanager", "Projektleiter"],
    "product manager": ["Produktmanager"],
    therapist: ["Physiotherapeut", "Ergotherapeut"],
    "physical therapist": ["Physiotherapeut", "Ergotherapeut"],
    physiotherapist: ["Physiotherapeut"],
    nurse: ["Pflegefachkraft", "Krankenpfleger"],
    accountant: ["Buchhalter", "Finanzbuchhalter"],
    "civil engineer": ["Bauingenieur", "Bauprojektleiter"],
    "mechanical engineer": ["Maschinenbauingenieur"],
    "electrical engineer": ["Elektroingenieur"],
    architect: ["Architekt", "Architektin"],
    "hotel manager": ["Hotelmanager", "Hoteldirektor"],
  };
  const terms = [...new Set([...(germanTerms[q] ?? []), keyword])].slice(0, 3);
  const searches = await Promise.allSettled(terms.map(async (term) => {
    const searchUrl = new URL("https://api.karriere.nrw/v1.0/opennrw/suche");
    searchUrl.searchParams.set("text", term);
    searchUrl.searchParams.set("page", "1");
    return await fetchJson(searchUrl.toString());
  }));
  const uniqueItems = new Map<string, any>();
  for (const result of searches) {
    if (result.status !== "fulfilled") continue;
    for (const item of result.value?.items ?? []) {
      if (item?.uuid && (!item.jobtype || item.jobtype === "joboffer")) {
        uniqueItems.set(String(item.uuid), item);
      }
    }
  }
  const details = await Promise.allSettled([...uniqueItems.values()].slice(0, 15)
    .map(async (item: any) => {
      const detailUrl = "https://api.karriere.nrw/v1.0/opennrw/stellenausschreibungen/" +
        encodeURIComponent(String(item.uuid)) + "/";
      const detail = await fetchJson(detailUrl);
      return { ...detail, _search: item };
    }));
  return details.filter((r: any) => r.status === "fulfilled").map((r: any) => r.value);
}

async function fetchECYLJobs(keyword: string): Promise<any[]> {
  const q = normalizeSearchText(keyword);
  const spanishTerms: Record<string, string[]> = {
    therapist: ["terapeuta", "fisioterapeuta", "terapeuta ocupacional"],
    "physical therapist": ["fisioterapeuta", "terapeuta ocupacional", "terapeuta"],
    physiotherapist: ["fisioterapeuta", "terapeuta ocupacional"],
    "software engineer": ["ingeniero de software", "desarrollador de software", "programador"],
    engineer: ["ingeniero", "ingeniera", "ingenieria"],
    "civil engineer": ["ingeniero civil", "ingeniera civil", "ingeniero de obra civil"],
    "mechanical engineer": ["ingeniero mecanico", "ingeniera mecanica"],
    "electrical engineer": ["ingeniero electrico", "ingeniera electrica"],
    accountant: ["contable", "contador", "contadora", "contabilidad"],
    nurse: ["enfermero", "enfermera", "enfermeria"],
    "product manager": ["gerente de producto", "responsable de producto", "product manager"],
    "project manager": ["jefe de proyecto", "gestor de proyectos", "project manager"],
    "hotel manager": ["gerente de hotel", "director de hotel", "hosteleria"],
    architect: ["arquitecto", "arquitecta", "arquitectura"],
  };
  const terms = [...new Set([...(spanishTerms[q] ?? []), keyword])].filter(Boolean).slice(0, 3);
  const batches = await Promise.allSettled(terms.map(async (term) => {
    const url = new URL("https://analisis.datosabiertos.jcyl.es/api/explore/v2.1/catalog/datasets/ofertas-de-empleo/records");
    url.searchParams.set("limit", "50");
    url.searchParams.set("order_by", "fecha_publicacion desc");
    url.searchParams.set("where", `search(titulo, '${term.replace(/'/g, "''")}')`);
    return await fetchJson(url.toString());
  }));
  const unique = new Map<string, any>();
  for (const result of batches) {
    if (result.status !== "fulfilled") continue;
    for (const row of result.value?.results ?? []) {
      const id = clean(row.identificador, 100);
      if (id && !unique.has(id)) unique.set(id, row);
    }
  }
  return [...unique.values()];
}


function normalizeUSAJobs(data: any): any[] {
  const items = data?.SearchResult?.SearchResultItems;
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => {
    const d = item?.MatchedObjectDescriptor ?? {};
    const remuneration = Array.isArray(d.PositionRemuneration)
      ? d.PositionRemuneration[0] ?? {}
      : d.PositionRemuneration ?? {};
    const min = Number(remuneration.MinimumRange);
    const max = Number(remuneration.MaximumRange);
    const applyValues = Array.isArray(d.ApplyURI) ? d.ApplyURI : d.ApplyURI ? [d.ApplyURI] : [];
    const applyUrl = applyValues.find((v: any) => typeof v === "string" && isValidHttpUrl(v));
    const positionUrl = clean(d.PositionURI, 1000);
    const url = clean(applyUrl || positionUrl, 1000);
    const location = clean(
      d.PositionLocationDisplay ||
      (Array.isArray(d.PositionLocation)
        ? d.PositionLocation.map((x: any) => [x?.LocationName, x?.CountrySubDivision?.ShortName].filter(Boolean).join(", ")).filter(Boolean).join(" / ")
        : ""),
      250,
    );
    const qualification = clean(d.QualificationSummary, 4000);
    const details = d.UserArea?.Details ?? {};
    const summary = clean(
      [qualification, details?.JobSummary, details?.Duties, details?.Requirements]
        .filter(Boolean).join(" "),
      5000,
    );
    const schedules = Array.isArray(d.PositionSchedule)
      ? d.PositionSchedule.map((x: any) => x?.Name).filter(Boolean)
      : [];
    const job = {
      source: "USAJOBS",
      external_id: clean(d.PositionID || item?.MatchedObjectId || positionUrl, 500),
      title: clean(d.PositionTitle, 250),
      company: clean(d.OrganizationName || d.DepartmentName || "U.S. Federal Government", 200),
      location: location || "United States",
      raw_country: "USA",
      country: "USA",
      description: summary,
      url,
      type: schedules,
      tags: Array.isArray(d.JobCategory)
        ? d.JobCategory.map((x: any) => x?.Name).filter(Boolean)
        : [],
      seniority: clean(d.JobGrade?.[0]?.Code || "", 100),
      posted: d.PublicationStartDate || d.PositionStartDate || null,
      salary_min: Number.isFinite(min) && min > 0 ? min : null,
      salary_max: Number.isFinite(max) && max > 0 ? max : null,
      currency: "USD",
      remote: Boolean(d.RemoteIndicator),
      is_remote: Boolean(d.RemoteIndicator),
    };
    return job;
  }).filter((job: any) =>
    job.external_id && job.title && job.company && job.description &&
    job.url && isValidHttpUrl(job.url)
  );
}

function normalizeSwedenJobTech(data: any): any[] {
  const hits = Array.isArray(data?.hits) ? data.hits : [];
  return hits.map((j: any) => {
    const address = j.workplace_address ?? {};
    const employer = j.employer ?? {};
    const description = j.description ?? {};
    const application = j.application_details ?? {};
    const url = clean(
      application.url || application.application_url || j.webpage_url ||
      j.url || j.source_url || "",
      1000,
    );
    const location = clean([
      address.municipality,
      address.region,
      address.country || "Sweden",
    ].filter(Boolean).join(", "), 250);
    const descriptionText = clean(
      typeof description === "string"
        ? description
        : description.text || description.text_formatted || description.html || "",
      5000,
    );
    return {
      source: "Sweden Platsbanken",
      external_id: clean(j.id || j.external_id || url, 300),
      title: clean(j.headline || j.title || "", 250),
      company: clean(employer.name || j.employer_name || j.company || "Employer not specified", 200),
      location: location || "Sweden",
      raw_country: "Sweden",
      country: "Sweden",
      description: descriptionText,
      url,
      type: arr(j.employment_type || j.employmentType || j.occupation?.label),
      tags: arr(j.occupation?.label || j.occupation_field?.label),
      seniority: "",
      posted: j.publication_date || j.published_at || j.publishedAt || null,
      salary_min: null,
      salary_max: null,
      currency: "SEK",
      remote: Boolean(j.remote_work || j.remote),
      is_remote: Boolean(j.remote_work || j.remote),
    };
  }).filter((job: any) =>
    job.external_id && job.title && job.description &&
    job.url && isValidHttpUrl(job.url)
  );
}

function normalizeJobicy(data: any): any[] {
  return (data.jobs ?? []).map((j: any) => {
    const job: any = {
      source: "Jobicy",
      external_id: String(j.id ?? j.url ?? ""),
      title: clean(j.jobTitle, 250),
      company: clean(j.companyName, 200),
      location: clean(j.jobGeo || j.location || "Remote", 200),
      raw_country: clean(j.country || j.countryName || j.country_name || "", 100),
      description: clean(j.jobDescription || j.jobExcerpt, 5000),
      url: clean(j.url, 1000),
      type: arr(j.jobType),
      tags: arr(j.jobIndustry),
      seniority: clean(j.jobLevel, 100),
      posted: j.pubDate,
      salary_min: Number(j.annualSalaryMin) || null,
      salary_max: Number(j.annualSalaryMax) || null,
      currency: clean(j.salaryCurrency, 10) || null,
      remote: true,
    };

    job.country = inferCountry(job.location, job.raw_country);
    job.is_remote = isRemoteJob(job);

    return job;
  });
}

function normalizeArbeitnow(data: any): any[] {
  return (data.data ?? []).slice(0, 120).map((j: any) => {
    const job: any = {
      source: "Arbeitnow",
      external_id: String(j.slug ?? j.url ?? ""),
      title: clean(j.title, 250),
      company: clean(j.company_name, 200),
      location: clean(
        j.location || (j.remote ? "Remote" : "Not specified"),
        200,
      ),
      raw_country: clean(j.country || j.country_name || j.countryName || "", 100),
      description: clean(j.description, 5000),
      url: clean(j.url, 1000),
      type: arr(j.job_types),
      tags: arr(j.tags),
      seniority: "",
      posted: j.created_at,
      salary_min: null,
      salary_max: null,
      currency: null,
      remote: j.remote === true,
    };

    job.country = inferCountry(job.location, job.raw_country);
    job.is_remote = isRemoteJob(job);

    return job;
  });
}



async function fetchNAVJobs(keyword: string): Promise<any> {
  const token = Deno.env.get("NAV_FEED_TOKEN") ?? "";
  if (!token) throw new Error("NAV_FEED_TOKEN is not configured");
  const headers = { Authorization: "Bearer " + token, Accept: "application/json" };
  const feedPages: any[] = [];
  let nextUrl = "https://pam-stilling-feed.nav.no/api/v1/feed";
  for (let page = 0; page < 2 && nextUrl; page++) {
    const parsedUrl = new URL(nextUrl);
    if (parsedUrl.hostname !== "pam-stilling-feed.nav.no" || parsedUrl.protocol !== "https:") throw new Error("NAV feed returned an unexpected page URL");
    const feed = await fetchJson(parsedUrl.toString(), { headers });
    feedPages.push(feed);
    const next = String(feed?.next_url ?? "");
    nextUrl = next ? new URL(next, "https://pam-stilling-feed.nav.no").toString() : "";
  }
  const words = normalizeSearchText(keyword).split(/\s+/).filter((word: string) => word.length >= 3 && !["the", "and", "for", "with"].includes(word));
  const candidates = feedPages.flatMap((page: any) => Array.isArray(page?.items) ? page.items : [])
    .filter((item: any) => String(item?._feed_entry?.status ?? "").toUpperCase() === "ACTIVE")
    .filter((item: any) => {
      const haystack = normalizeSearchText(String(item?.title ?? "") + " " + String(item?.content_text ?? ""));
      return words.some((word: string) => haystack.includes(word));
    }).slice(0, 18);
  const details: any[] = [];
  for (let start = 0; start < candidates.length; start += 6) {
    const settled = await Promise.allSettled(candidates.slice(start, start + 6).map((item: any) => {
      const detailUrl = new URL(String(item.url ?? ""), "https://pam-stilling-feed.nav.no");
      if (detailUrl.hostname !== "pam-stilling-feed.nav.no" || detailUrl.protocol !== "https:") throw new Error("NAV feed item returned an unexpected detail URL");
      return fetchJson(detailUrl.toString(), { headers });
    }));
    for (const result of settled) if (result.status === "fulfilled" && result.value && typeof result.value === "object") details.push(result.value);
  }
  return { items: details };
}

function normalizeNAVFeed(data: any): any[] {
  const rows = Array.isArray(data?.items) ? data.items : [];
  return rows.map((entry: any) => {
    const ad = entry?.ad_content ?? entry?.json ?? entry;
    const location = Array.isArray(ad?.workLocations) ? ad.workLocations[0] ?? {} : {};
    const employer = ad?.employer?.name ?? entry?._feed_entry?.businessName ?? "";
    const sourceUrl = clean(ad?.sourceurl ?? ad?.link ?? entry?.url, 1000);
    const applyUrl = clean(ad?.applicationUrl ?? ad?.link ?? sourceUrl, 1000);
    const description = clean(String(ad?.description ?? entry?.content_text ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " "), 5000);
    const active = String(entry?.status ?? entry?._feed_entry?.status ?? "").toUpperCase() === "ACTIVE";
    const job = {
      source: "Norway Arbeidsplassen NAV",
      external_id: clean(ad?.uuid ?? entry?.uuid ?? entry?._feed_entry?.uuid, 200),
      title: clean(ad?.title ?? ad?.jobtitle ?? entry?.title ?? entry?._feed_entry?.title, 250),
      company: clean(employer, 200),
      location: clean([location.city, location.municipal, location.county, location.country || "Norway"].filter(Boolean).join(", "), 250),
      raw_country: clean(location.country || "Norway", 100),
      description,
      url: applyUrl,
      source_listing_url: sourceUrl,
      type: [clean(ad?.engagementtype, 100), clean(ad?.extent, 100)].filter(Boolean),
      tags: arr(ad?.occupationCategories).flatMap((x: any) => [x?.level1, x?.level2]).filter(Boolean),
      seniority: "",
      posted: ad?.published ?? ad?.updated ?? entry?.sistEndret ?? null,
      salary_min: null, salary_max: null, currency: null, remote: false, is_remote: false,
    };
    return active && job.external_id && job.title && description.length >= 80 && isValidHttpUrl(applyUrl) && isValidHttpUrl(sourceUrl) && new URL(applyUrl).hostname !== "pam-stilling-feed.nav.no" ? job : null;
  }).filter(Boolean);
}


function normalizeAshby(data: any, sourceName: string): any[] {
  const rows = Array.isArray(data?.jobs) ? data.jobs : [];
  const employer = clean(sourceName.replace(/^Ashby\\s*-\\s*/i, ""), 200);
  return rows.filter((j: any) => j?.isListed === true).slice(0, 100).map((j: any) => {
    const address = j?.address?.postalAddress ?? {};
    const country = clean(address.addressCountry, 100);
    const location = clean([
      j.location,
      address.addressLocality,
      address.addressRegion,
      country,
    ].filter(Boolean).join(", "), 250);
    const jobUrl = clean(j.jobUrl, 1000);
    const applyUrl = clean(j.applyUrl, 1000);
    const description = clean(
      String(j.descriptionPlain || j.descriptionHtml || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/\\s+/g, " "),
      5000,
    );
    return {
      source: sourceName,
      external_id: jobUrl || applyUrl,
      title: clean(j.title, 250),
      company: employer,
      location: location || (j.workplaceType === "Remote" ? "Remote" : ""),
      raw_country: country,
      description,
      url: isValidHttpUrl(applyUrl) ? applyUrl : jobUrl,
      source_listing_url: isValidHttpUrl(jobUrl) ? jobUrl : applyUrl,
      type: arr(j.employmentType),
      tags: [clean(j.department, 100), clean(j.team, 100)].filter(Boolean),
      seniority: "",
      posted: j.publishedAt,
      is_remote: j.workplaceType === "Remote",
    };
  });
}

function normalizeRemoteOk(data: any): any[] {
  const listings = Array.isArray(data) ? data.slice(1, 301) : [];
  const cutoff = Date.now() - 60 * 24 * 60 * 60 * 1000;
  return listings.map((j: any) => {
    const description = clean(
      String(j.description ?? "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/\s+/g, " "),
      5000,
    );
    const posted = j.date ? new Date(String(j.date)) : null;
    const job: any = {
      source: "Remote OK",
      external_id: String(j.id ?? j.slug ?? j.url ?? ""),
      title: clean(j.position, 250),
      company: clean(j.company, 200),
      location: clean(j.location || "Remote", 200),
      raw_country: clean(j.country || j.country_name || j.countryName || "", 100),
      description,
      url: clean(j.url, 1000),
      type: arr(j.type),
      tags: arr(j.tags),
      seniority: "",
      posted: j.date,
      salary_min: Number(j.salary_min) || null,
      salary_max: Number(j.salary_max) || null,
      currency: null,
      // Remote OK is a remote-only job board; geographic labels such as
      // "US Only" or "Worldwide" restrict eligibility, not work mode.
      remote: true,
    };
    job.country = inferCountry(job.location, job.raw_country);
    job.is_remote = isRemoteJob(job);
    let validHost = false;
    try { validHost = new URL(job.url).hostname.toLowerCase() === "remoteok.com" || new URL(job.url).hostname.toLowerCase() === "www.remoteok.com"; } catch { validHost = false; }
    return job.external_id && job.title && job.company &&
      job.title.length >= 4 &&
      !/^(jobs?|job title|how apply|classic|hiring process)$/i.test(job.title) &&
      description.length >= 120 &&
      !/lorem ipsum|your job description here|sorry, no results were found|please complete the following form/i.test(description) &&
      validHost && posted && !Number.isNaN(posted.getTime()) &&
      posted.getTime() >= cutoff
      ? job
      : null;
  }).filter(Boolean);
}


function normalizeHimalayas(data: any, requestedCountry: string): any[] {
  const rows = Array.isArray(data?.jobs) ? data.jobs : Array.isArray(data?.results) ? data.results : [];
  const requested = normalizeSearchText(requestedCountry);
  const countryFiltered = Boolean(requestedCountry) && !["remote", "remote work", "worldwide", "anywhere", "global"].includes(requested);
  return rows.map((j: any) => {
    const restrictions = Array.isArray(j.locationRestrictions) ? j.locationRestrictions.map((x: any) => clean(x?.name ?? x, 100)).filter(Boolean) : [];
    const location = restrictions.length ? restrictions.join(", ") : "Worldwide remote";
    const jobUrl = clean(j.guid || j.applicationLink, 1000);
    const applyUrl = clean(j.applicationLink, 1000);
    const description = clean(String(j.description || j.excerpt || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&#39;|&apos;/gi, "'").replace(/&quot;/gi, '"').replace(/\s+/g, " "), 5000);
    const expiry = Number(j.expiryDate);
    const expiryMs = expiry > 0 ? (expiry < 1e12 ? expiry * 1000 : expiry) : null;
    const pub = Number(j.pubDate);
    const posted = pub > 0 ? new Date(pub < 1e12 ? pub * 1000 : pub).toISOString() : null;
    const annualSalary = !j.salaryPeriod || j.salaryPeriod === "annual";
    const job: any = {
      source: "Himalayas", external_id: clean(j.guid || applyUrl, 500),
      title: clean(j.title, 250), company: clean(j.companyName, 200),
      location, raw_country: restrictions.join(", "), description,
      url: applyUrl || jobUrl, source_listing_url: jobUrl,
      type: arr(j.employmentType), tags: [...arr(j.categories), ...arr(j.parentCategories)],
      seniority: arr(j.seniority).join(", "), posted,
      salary_min: annualSalary ? (Number(j.minSalary) || null) : null,
      salary_max: annualSalary ? (Number(j.maxSalary) || null) : null,
      currency: clean(j.currency, 10) || null, remote: true, geo_eligible: countryFiltered,
    };
    job.country = restrictions.length === 1 ? (normalizeCountry(restrictions[0]) || restrictions[0]) : null;
    job.is_remote = true;
    return job.external_id && job.title && job.company && description.length >= 80 &&
      isValidHttpUrl(job.url) && isValidHttpUrl(job.source_listing_url) &&
      (!expiryMs || expiryMs > Date.now()) ? job : null;
  }).filter(Boolean);
}

function normalizeMarriottJobs(data: any): any[] {
  const rows = Array.isArray(data?.items?.[0]?.requisitionList)
    ? data.items[0].requisitionList
    : [];
  const countryCodes: Record<string, string> = {
    US: "USA", GB: "UK", UK: "UK", AE: "United Arab Emirates", SA: "Saudi Arabia",
    EG: "Egypt", IN: "India", JP: "Japan", SG: "Singapore", MY: "Malaysia",
    TH: "Thailand", ID: "Indonesia", MV: "Maldives", CR: "Costa Rica",
    MX: "Mexico", CA: "Canada", AU: "Australia", NZ: "New Zealand",
    DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands",
    CH: "Switzerland", QA: "Qatar", BH: "Bahrain", JO: "Jordan", OM: "Oman",
    KW: "Kuwait", TR: "Turkey", BR: "Brazil", PH: "Philippines", KR: "South Korea",
    VN: "Vietnam", ZA: "South Africa", NG: "Nigeria", KE: "Kenya", PK: "Pakistan",
    LK: "Sri Lanka", TW: "Taiwan", HK: "Hong Kong", IE: "Ireland", PT: "Portugal",
    AT: "Austria", BE: "Belgium", SE: "Sweden", NO: "Norway", DK: "Denmark",
    FI: "Finland", PL: "Poland", CZ: "Czechia", HU: "Hungary", RO: "Romania",
    AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", EC: "Ecuador",
  };
  return rows.map((row: any) => {
    const id = clean(row.Id, 100);
    const title = clean(row.Title, 250);
    const location = clean(row.PrimaryLocation || "", 250);
    const code = clean(row.PrimaryLocationCountry, 4).toUpperCase();
    const rawCountry = countryCodes[code] || "";
    const details = [
      row.ShortDescriptionStr,
      row.ExternalResponsibilitiesStr,
      row.ExternalQualificationsStr,
    ].filter((v) => typeof v === "string" && v.trim()).join(" ");
    const description = clean(details || "Official Marriott vacancy. Open the original listing to review the full job description, responsibilities and application requirements.", 5000);
    const remote = /ORA_REMOTE/i.test(String(row.WorkplaceTypeCode || "")) ||
      /^remote$/i.test(clean(row.WorkplaceType, 40));
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const url = id
      ? `https://ejwl.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX/job/${encodeURIComponent(id)}`
      : "";
    return {
      source: "Marriott Careers",
      external_id: id,
      title,
      company: "Marriott",
      location: location || rawCountry || (remote ? "Remote" : "Location not specified"),
      raw_country: rawCountry,
      country: inferCountry(location, rawCountry),
      description,
      url,
      source_listing_url: url,
      type: [clean(row.JobSchedule || row.JobType || "", 100)].filter(Boolean),
      tags: [row.JobFamily, row.JobFunction, row.Department, row.Organization]
        .map((v: any) => typeof v === "string" ? clean(v, 100) : "")
        .filter(Boolean),
      seniority: clean(row.ManagerLevel || row.StudyLevel || "", 100),
      posted: row.PostedDate || null,
      is_remote: remote,
    };
  }).filter((job: any) =>
    job.external_id && job.title && job.description &&
    isValidHttpUrl(job.url)
  );
}

function normalizeAccorJobs(data: any): any[] {
  const pages = Array.isArray(data?.pages) ? data.pages : [];
  const output: any[] = [];
  const seen = new Set<string>();
  for (const html of pages) {
    if (typeof html !== "string") continue;
    const anchors = /<a[^>]*class=["'][^"']*attrax-vacancy-tile__title[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let match: RegExpExecArray | null;
    while ((match = anchors.exec(html)) !== null) {
      const href = clean(match[1], 1000);
      const title = decodeAccorHtml(match[2]);
      const idMatch = href.match(/jid-(\d+)/i);
      const id = idMatch?.[1] || href;
      if (!title || !href || seen.has(id)) continue;
      seen.add(id);
      const tileStart = Math.max(
        html.lastIndexOf("<div class='attrax-vacancy-tile", match.index),
        html.lastIndexOf('<div class="attrax-vacancy-tile', match.index),
      );
      const nextSingle = html.indexOf("<div class='attrax-vacancy-tile", match.index + match[0].length);
      const nextDouble = html.indexOf('<div class="attrax-vacancy-tile', match.index + match[0].length);
      const nextCandidates = [nextSingle, nextDouble].filter((v) => v >= 0);
      const tileEnd = nextCandidates.length ? Math.min(...nextCandidates) : Math.min(html.length, match.index + 9000);
      const tile = html.slice(tileStart >= 0 ? tileStart : match.index, tileEnd);
      const field = (pattern: RegExp) => {
        const found = tile.match(pattern);
        return found ? decodeAccorHtml(found[1]) : "";
      };
      const location = field(/attrax-vacancy-tile__location-freetext[\s\S]{0,800}?attrax-vacancy-tile__item-value[^>]*>([\s\S]*?)<\/p>/i);
      const schedule = field(/attrax-vacancy-tile__option-job-schedule[\s\S]{0,700}?attrax-vacancy-tile__item-value[^>]*>([\s\S]*?)<\/p>/i);
      const experience = field(/attrax-vacancy-tile__option-experience-level[\s\S]{0,700}?attrax-vacancy-tile__item-value[^>]*>([\s\S]*?)<\/p>/i);
      const salary = field(/attrax-vacancy-tile__salary-value[^>]*>([\s\S]*?)<\/p>/i);
      const url = new URL(href, "https://careers.accor.com").toString();
      const remote = /\b(remote|work from home)\b/i.test(location);
      output.push({
        source: "Accor Careers",
        external_id: id,
        title,
        company: "Accor",
        location: location || "Location not specified",
        country: inferCountry(location, ""),
        description: "Official Accor vacancy. Open the original listing for the full role description, responsibilities and application requirements.",
        url,
        source_listing_url: url,
        type: schedule ? [schedule] : [],
        tags: [experience].filter(Boolean),
        seniority: experience,
        salary_text: salary || null,
        is_remote: remote,
      });
    }
  }
  return output;
}

function normalizeHiltonJobs(data: any): any[] {
  const rows = Array.isArray(data?.items?.[0]?.requisitionList)
    ? data.items[0].requisitionList
    : [];
  const countryCodes: Record<string, string> = {
    US: "USA", GB: "UK", UK: "UK", AE: "United Arab Emirates", SA: "Saudi Arabia",
    EG: "Egypt", IN: "India", JP: "Japan", SG: "Singapore", MY: "Malaysia",
    TH: "Thailand", ID: "Indonesia", MV: "Maldives", CR: "Costa Rica",
    MX: "Mexico", CA: "Canada", AU: "Australia", NZ: "New Zealand",
    DE: "Germany", FR: "France", ES: "Spain", IT: "Italy", NL: "Netherlands",
    CH: "Switzerland", QA: "Qatar", BH: "Bahrain", JO: "Jordan", OM: "Oman",
    KW: "Kuwait", TR: "Turkey", BR: "Brazil", PH: "Philippines", KR: "South Korea",
    VN: "Vietnam", ZA: "South Africa", NG: "Nigeria", KE: "Kenya", PK: "Pakistan",
    LK: "Sri Lanka", TW: "Taiwan", HK: "Hong Kong", IE: "Ireland", PT: "Portugal",
    AT: "Austria", BE: "Belgium", SE: "Sweden", NO: "Norway", DK: "Denmark",
    FI: "Finland", PL: "Poland", CZ: "Czechia", HU: "Hungary", RO: "Romania",
    AR: "Argentina", CL: "Chile", CO: "Colombia", PE: "Peru", EC: "Ecuador",
  };
  return rows.map((row: any) => {
    const id = clean(row.Id, 100);
    const title = clean(row.Title, 250);
    const location = clean(row.PrimaryLocation || row.Location || "", 250);
    const code = clean(row.PrimaryLocationCountry, 4).toUpperCase();
    const rawCountry = countryCodes[code] || "";
    const description = clean(row.ShortDescriptionStr || "", 5000);
    const remote = /ORA_REMOTE/i.test(String(row.WorkplaceTypeCode || "")) ||
      /^remote$/i.test(clean(row.WorkplaceType, 40));
    const job: any = {
      source: "Hilton Careers",
      external_id: id,
      title,
      company: "Hilton",
      location: location || rawCountry || "Not specified",
      raw_country: rawCountry,
      country: inferCountry(location, rawCountry),
      description,
      url: id
        ? `https://efet.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1009/job/${encodeURIComponent(id)}`
        : "",
      type: [clean(row.JobSchedule || row.JobType || "", 100)].filter(Boolean),
      tags: [row.Category, row.JobFamily, row.JobFunction].map((v: any) =>
        typeof v === "string" ? clean(v, 100) : clean(v?.Meaning || v?.Name || v?.label || "", 100)
      ).filter(Boolean),
      seniority: clean(row.JobLevel || "", 100),
      posted: row.PostedDate || row.ExternalPostedStartDate || null,
      remote,
      is_remote: remote,
    };
    return job;
  }).filter((job: any) =>
    job.external_id && job.title && job.description.length >= 20 &&
    isValidHttpUrl(job.url)
  );
}


// Generic adapters for employer-owned public career boards.
async function fetchRegisteredEmployerJobs(sourceRow: any): Promise<any[]> {
  const sourceName = clean(sourceRow?.name, 200), sourceUrl = clean(sourceRow?.source_url, 1000);
  if (!sourceName || !isValidHttpUrl(sourceUrl)) return [];
  const page = new URL(sourceUrl), host = page.hostname.toLowerCase().replace(/^www\./, "");
  const slug = page.pathname.split("/").filter(Boolean)[0] || "";
  if (!slug) return [];
  let rows: any[] = [], provider = "";
  if (host === "boards.greenhouse.io" || host === "job-boards.greenhouse.io" || host === "job-boards.eu.greenhouse.io") {
    provider = "Greenhouse"; const apiHost = host.includes(".eu.") ? "boards-api.eu.greenhouse.io" : "boards-api.greenhouse.io";
    const data = await fetchJson("https://" + apiHost + "/v1/boards/" + encodeURIComponent(slug) + "/jobs?content=true"); rows = Array.isArray(data?.jobs) ? data.jobs : [];
  } else if (host === "jobs.lever.co" || host === "jobs.eu.lever.co") {
    provider = "Lever"; const apiHost = host.includes(".eu.") ? "api.eu.lever.co" : "api.lever.co";
    const data = await fetchJson("https://" + apiHost + "/v0/postings/" + encodeURIComponent(slug) + "?mode=json"); rows = Array.isArray(data) ? data : [];
  } else if (host === "jobs.ashbyhq.com") {
    const data = await fetchJson("https://api.ashbyhq.com/posting-api/job-board/" + encodeURIComponent(slug) + "?includeCompensation=true"); return normalizeAshby(data, sourceName);
  } else if (host === "apply.workable.com") {
    provider = "Workable"; const data = await fetchJson("https://apply.workable.com/api/v1/widget/accounts/" + encodeURIComponent(slug) + "?details=true"); rows = Array.isArray(data?.jobs) ? data.jobs : Array.isArray(data) ? data : [];
  } else if (host === "jobs.smartrecruiters.com" || host === "careers.smartrecruiters.com") {
    provider = "SmartRecruiters"; const data = await fetchJson("https://api.smartrecruiters.com/v1/companies/" + encodeURIComponent(slug) + "/postings?limit=100&offset=0"); rows = Array.isArray(data?.content) ? data.content : [];
  } else if (host.endsWith(".recruitee.com")) {
    provider = "Recruitee"; const account = host.split(".")[0]; const data = await fetchJson("https://" + account + ".recruitee.com/api/offers/"); rows = Array.isArray(data?.offers) ? data.offers : [];
  } else return [];

  return rows.map((row: any) => {
    let title = "", company = sourceName.replace(/^.*?\s*-\s*/, ""), location = "", description = "", applyUrl = "", listingUrl = "", externalId = "";
    let posted: any = null, employment: any[] = [], tags: any[] = [], remote = false, country = "";
    if (provider === "Greenhouse") {
      title = clean(row.title,250); company = clean(row.company_name || company,200); location = clean(row.location?.name,250);
      description = clean(String(row.content || "").replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&amp;/gi,"&").replace(/<[^>]*>/g," ").replace(/\s+/g," "),5000);
      listingUrl = clean(row.absolute_url,1000); applyUrl = listingUrl; externalId = String(row.id || listingUrl); posted = dateOrNull(row.first_published || row.updated_at);
      employment = arr(row.metadata?.employment_type); tags = [...arr(row.departments),...arr(row.offices)];
    } else if (provider === "Lever") {
      const cat = row.categories || {}; title = clean(row.text,250); company = clean(row.company || company,200);
      location = clean([cat.location,...arr(cat.allLocations)].filter(Boolean).join(", "),250);
      description = clean(String(row.descriptionPlain || row.descriptionBodyPlain || row.description || "").replace(/<[^>]*>/g," ").replace(/\s+/g," "),5000);
      listingUrl = clean(row.hostedUrl,1000); applyUrl = clean(row.applyUrl,1000) || listingUrl; externalId = String(row.id || listingUrl);
      const created = Number(row.createdAt); posted = created > 0 ? new Date(created < 1e12 ? created*1000 : created).toISOString() : null;
      employment = arr(cat.commitment); tags = [...arr(cat.department),...arr(cat.team)]; remote = clean(row.workplaceType,40).toLowerCase() === "remote";
    } else if (provider === "Workable") {
      title = clean(row.title || row.name,250); company = clean(row.company?.name || row.company_name || company,200);
      location = clean(row.location?.location_str || row.location || row.city,250); description = clean(String(row.description || row.description_text || "").replace(/<[^>]*>/g," ").replace(/\s+/g," "),5000);
      listingUrl = clean(row.url || row.shortlink,1000); applyUrl = clean(row.application_url || row.url || row.shortlink,1000); externalId = String(row.shortcode || row.id || listingUrl);
      posted = dateOrNull(row.created_at || row.published_at); employment = arr(row.employment_type || row.type); tags = [...arr(row.department),...arr(row.team)]; remote = row.remote === true || /remote/i.test(location);
    } else if (provider === "SmartRecruiters") {
      title = clean(row.name,250); company = clean(row.company?.name || company,200); location = clean([row.location?.city,row.location?.region,row.location?.country].filter(Boolean).join(", "),250);
      country = clean(row.location?.country,100); listingUrl = clean(row.ref || ("https://jobs.smartrecruiters.com/" + encodeURIComponent(slug) + "/" + encodeURIComponent(String(row.id || ""))),1000);
      applyUrl = listingUrl; externalId = String(row.id || listingUrl); posted = dateOrNull(row.releasedDate); employment = arr(row.typeOfEmployment?.label); tags = [row.department?.label,row.function?.label].filter(Boolean);
      remote = row.location?.remote === true; description = clean(row.jobAd?.sections?.jobDescription?.text || row.jobAd?.sections?.qualifications?.text || "",5000);
    } else if (provider === "Recruitee") {
      title = clean(row.title,250); company = clean(row.company_name || company,200); location = clean(row.location || row.city,250);
      description = clean(String([row.description,row.requirements].filter(Boolean).join(" ")).replace(/<[^>]*>/g," ").replace(/\s+/g," "),5000);
      listingUrl = clean(row.careers_url || row.url,1000); applyUrl = listingUrl; externalId = String(row.id || listingUrl); posted = dateOrNull(row.published_at || row.created_at);
      employment = arr(row.employment_type_code || row.employment_type); tags = [row.department].filter(Boolean); remote = row.remote === true || /remote/i.test(location);
    }
    const validApply = isValidHttpUrl(applyUrl) ? applyUrl : listingUrl;
    if (!title || !company || description.length < 30 || !isValidHttpUrl(validApply) || !isValidHttpUrl(listingUrl)) return null;
    if (provider === "Greenhouse" && !["job-boards.greenhouse.io","boards.greenhouse.io"].includes(new URL(listingUrl).hostname)) return null;
    if (provider === "Lever" && !["jobs.lever.co","jobs.eu.lever.co"].includes(new URL(listingUrl).hostname)) return null;
    return {source:sourceName,external_id:externalId,title,company,location:location || (remote ? "Remote" : "Location not specified"),raw_country:country,country:country || inferCountry(location,""),description,url:validApply,source_listing_url:listingUrl,type:employment,tags,seniority:"",posted,salary_min:null,salary_max:null,currency:null,remote,is_remote:remote};
  }).filter(Boolean);
}


function normalizeKarriereNRW(data: any[]): any[] {
  return (Array.isArray(data) ? data : []).map((detail: any) => {
    const search = detail._search ?? {};
    const listingUrl = clean(detail.url, 1000);
    const directApply = clean(detail.jetzt_bewerben, 1000);
    const location = clean([
      detail.ort || detail.dienststelle?.ort || search.location,
      "Nordrhein-Westfalen", "Germany",
    ].filter(Boolean).join(", "), 250);
    const description = decodeAccorHtml(String(detail.stellenbeschreibung ?? ""));
    const employer = clean(
      detail.ausschreibende_behoerde || detail.behoerde ||
      detail.dienststelle?.benennung_dienststelle || search.authority || "", 200,
    );
    return {
      source: "Germany Karriere.NRW Open Data",
      external_id: clean(detail.uuid || search.uuid, 100),
      title: clean(detail.titel_der_stelle || search.title, 250),
      company: employer,
      location, raw_country: "Germany", country: "Germany",
      description: clean(description, 5000),
      url: isValidHttpUrl(directApply) ? directApply : listingUrl,
      source_listing_url: listingUrl,
      type: arr(detail.arbeitszeit),
      tags: [...arr(detail.taetigkeitsfeld), ...arr(detail.interessensgebiete)],
      seniority: clean(detail.laufbahngruppe, 100),
      posted: detail.erscheinungsdatum || search.published || null,
      remote: false, is_remote: false,
      salary_min: null, salary_max: null, currency: null,
    };
  }).filter((job: any) =>
    job.external_id && job.title && job.company && job.description.length >= 80 &&
    isValidHttpUrl(job.url) && isValidHttpUrl(job.source_listing_url)
  );
}

function inferECYLEmployer(description: string): string {
  const text = decodeAccorHtml(description);
  const patterns = [
    /(?:empresa|empleador(?:a)?)\s*[:：-]\s*([^.;,\n]{3,100})/i,
    /para\s+(?:la\s+)?empresa\s+(?:de\s+)?([^.;,\n]{3,100})/i,
    /convoca\s*[:：-]\s*([^.;,\n]{3,100})/i,
    /((?:Ayuntamiento|Diputación|Universidad|Hospital|Residencia)\s+(?:de|del|la)?\s*[^.;,\n]{2,80})/i,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return clean(match[1], 180);
  }
  return "";
}

function normalizeECYL(data: any[]): any[] {
  return (Array.isArray(data) ? data : []).map((row: any) => {
    const description = decodeAccorHtml(String(row.descripcion ?? ""));
    const employer = inferECYLEmployer(String(row.descripcion ?? ""));
    const listingUrl = clean(row.enlace_al_contenido, 1000);
    const location = clean([
      row.localidad_asset0, row.provincia, "Castilla y León", "Spain",
    ].filter(Boolean).join(", "), 250);
    return {
      source: "Spain ECYL Open Vacancies",
      external_id: clean(row.identificador, 100),
      title: clean(row.titulo, 250),
      company: employer,
      location, raw_country: "Spain", country: "Spain",
      description: clean(description, 5000),
      url: listingUrl, source_listing_url: listingUrl,
      type: arr(row.tipo_contrato || row.jornada), tags: [], seniority: "",
      posted: row.fecha_publicacion || row.actualizacionmetadatos || null,
      remote: false, is_remote: false,
      salary_min: null, salary_max: null, currency: null,
    };
  }).filter((job: any) =>
    job.external_id && job.title && job.company && job.description.length >= 80 &&
    isValidHttpUrl(job.url)
  );
}

function normalizeSwedenJobAdLinks(data: any): any[] {
  const hits = Array.isArray(data?.hits) ? data.hits : [];
  return hits.map((hit: any) => {
    const address = Array.isArray(hit.workplace_addresses) ? hit.workplace_addresses[0] : null;
    const sourceLink = Array.isArray(hit.source_links) ? hit.source_links.find((x: any) => isValidHttpUrl(x?.url)) : null;
    const url = clean(sourceLink?.url, 1000);
    const location = clean([address?.municipality, address?.region, address?.country || "Sweden"].filter(Boolean).join(", "), 250);
    const field = clean(hit.occupation_field?.label, 120);
    const group = clean(hit.occupation_group?.label, 120);
    const posted = dateOrNull(hit.publication_date);
    const description = clean(hit.brief || "", 4000);
    return {
      source: "Sweden JobAd Links",
      external_id: clean(hit.id, 300),
      title: clean(hit.headline, 250),
      company: clean(hit.employer?.name, 200),
      location: location || "Sweden",
      raw_country: "Sweden",
      country: "Sweden",
      description,
      url,
      source_listing_url: url,
      type: [],
      tags: [field, group].filter(Boolean),
      seniority: "",
      posted,
      salary_min: null,
      salary_max: null,
      currency: null,
      remote: false,
      is_remote: false,
    };
  }).filter((job: any) => job.external_id && job.title && job.company &&
    job.description.length >= 20 && isValidHttpUrl(job.url) &&
    new URL(job.url).hostname.endsWith("arbetsformedlingen.se"));
}

function normalizeLeverSpotify(data: any): any[] {
  const rows = Array.isArray(data) ? data : [];
  const countryNames: Record<string, string> = {
    US: "USA", GB: "UK", IN: "India", SE: "Sweden", CA: "Canada",
    AU: "Australia", DE: "Germany", FR: "France", NL: "Netherlands",
    IE: "Ireland", ES: "Spain", IT: "Italy", PL: "Poland", SG: "Singapore",
    BR: "Brazil", MX: "Mexico", JP: "Japan", KR: "South Korea",
    AE: "United Arab Emirates", ZA: "South Africa",
  };
  return rows.map((j: any) => {
    const category = j.categories ?? {};
    const countryCode = clean(j.country, 4).toUpperCase();
    const countryName = countryNames[countryCode] ?? "";
    const city = clean(category.location, 180);
    const allLocations = arr(category.allLocations);
    const location = [...new Set([city, ...allLocations, countryName].filter(Boolean))].join(", ");
    const hostedUrl = clean(j.hostedUrl, 1000);
    const applyUrl = clean(j.applyUrl, 1000);
    const description = clean(
      String(j.descriptionPlain || j.descriptionBodyPlain || j.description || "")
        .replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&").replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"').replace(/\s+/g, " "),
      5000,
    );
    const workplace = clean(j.workplaceType, 40).toLowerCase();
    const postedMs = Number(j.createdAt);
    const posted = postedMs > 0
      ? new Date(postedMs < 1e12 ? postedMs * 1000 : postedMs).toISOString()
      : null;
    const job: any = {
      source: "Lever - Spotify",
      external_id: clean(j.id || hostedUrl, 500),
      title: clean(j.text, 250),
      company: "Spotify",
      location: location || "Location not specified",
      raw_country: countryName,
      country: countryName || null,
      description,
      url: applyUrl,
      source_listing_url: hostedUrl,
      type: arr(category.commitment),
      tags: [...arr(category.department), ...arr(category.team)],
      seniority: "",
      posted,
      salary_min: null,
      salary_max: null,
      currency: null,
      remote: workplace === "remote",
      is_remote: workplace === "remote",
    };
    return job.external_id && job.title && description.length >= 100 &&
      isValidHttpUrl(hostedUrl) && isValidHttpUrl(applyUrl) &&
      new URL(hostedUrl).hostname === "jobs.lever.co" ? job : null;
  }).filter(Boolean);
}


async function fetchGreenhouseStripeJobs(keyword: string): Promise<any> {
  // Fetch lightweight public metadata first. Greenhouse's content=true list
  // response can be very large; retrieve full descriptions only for relevant
  // titles, in small bounded batches, to protect Edge Function CPU and memory.
  const listing = await fetchJson(
    "https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=false",
  );
  const rows = Array.isArray(listing) ? listing : Array.isArray(listing?.jobs) ? listing.jobs : [];
  const words = normalizeSearchText(keyword)
    .split(/\\s+/)
    .filter((word: string) => word.length >= 3 && !["the", "and", "for", "with", "senior", "junior"].includes(word));
  const candidates = rows
    .filter((job: any) => job?.id && clean(job.title, 250) &&
      words.some((word: string) => normalizeSearchText(job.title).includes(word)))
    .slice(0, 24);
  const details: any[] = [];
  for (let start = 0; start < candidates.length; start += 6) {
    const batch = candidates.slice(start, start + 6);
    const settled = await Promise.allSettled(batch.map((job: any) =>
      fetchJson(`https://boards-api.greenhouse.io/v1/boards/stripe/jobs/${encodeURIComponent(String(job.id))}`)
    ));
    for (const result of settled) {
      if (result.status === "fulfilled" && result.value && typeof result.value === "object") {
        details.push(result.value);
      }
    }
  }
  return { jobs: details };
}


function normalizeGreenhouseStripe(data: any): any[] {
  const rows = Array.isArray(data?.jobs) ? data.jobs : [];
  return rows.map((j: any) => {
    const absoluteUrl = clean(j.absolute_url, 1000);
    const rawContent = String(j.content || "")
      .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
      .replace(/&amp;/gi, "&");
    const description = clean(
      rawContent.replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ").replace(/\s+/g, " "),
      5000,
    );
    const location = clean(j.location?.name || "", 250);
    const posted = dateOrNull(j.first_published || j.updated_at);
    const remote = /remote|distributed|anywhere/i.test(location);
    const job: any = {
      source: "Greenhouse - Stripe",
      external_id: clean(j.id || j.internal_job_id || absoluteUrl, 500),
      title: clean(j.title, 250),
      company: "Stripe",
      location: location || "Location not specified",
      raw_country: "",
      country: inferCountry(location, ""),
      description,
      url: absoluteUrl,
      source_listing_url: absoluteUrl,
      type: arr(j.metadata?.employment_type),
      tags: [...arr(j.departments), ...arr(j.offices)],
      seniority: "",
      posted,
      salary_min: null,
      salary_max: null,
      currency: null,
      remote,
      is_remote: remote,
    };
    return job.external_id && job.title && description.length >= 100 &&
      isValidHttpUrl(absoluteUrl) &&
      new URL(absoluteUrl).hostname === "stripe.com" ? job : null;
  }).filter(Boolean);
}

function normalizeYubHub(data: any): any[] {
  // The public search API has returned both wrapped and direct collection shapes.
  // Accept only object rows with a usable title and employer application URL.
  const rows = Array.isArray(data) ? data :
    Array.isArray(data?.jobs) ? data.jobs :
    Array.isArray(data?.results) ? data.results :
    Array.isArray(data?.data?.jobs) ? data.data.jobs :
    Array.isArray(data?.data?.results) ? data.data.results :
    Array.isArray(data?.data) ? data.data : [];

  return rows.slice(0, 80).map((j: any) => {
    const rawLocation = j.location ?? j.location_name ?? j.locationName ?? j.city ?? ""; 
    const rawCountry = j.country_name ?? j.countryName ?? j.country ?? j.country_code ?? j.countryCode ?? "";
    const location = typeof rawLocation === "string"
      ? clean(rawLocation, 200)
      : clean(rawLocation?.name ?? rawLocation?.display_name ?? rawLocation?.label ?? "", 200);
    const companyValue = j.company ?? j.employer ?? j.company_name ?? j.companyName ?? "";
    const company = typeof companyValue === "string"
      ? clean(companyValue, 200)
      : clean(companyValue?.name ?? companyValue?.display_name ?? "", 200);
    const description = clean(
      String(j.description ?? j.description_text ?? j.descriptionHtml ?? "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&quot;/gi, '"')
        .replace(/\s+/g, " "),
      5000,
    );
    const url = clean(
      j.apply_url ?? j.applyUrl ?? j.application_url ?? j.applicationUrl ??
      j.url ?? j.canonical_url ?? j.canonicalUrl ?? j.source_url ?? "",
      1000,
    );
    const categoryTags = [
      ...arr(j.skills ?? j.tags),
      ...arr(j.category),
      ...arr(j.industry),
    ];
    const tags = [...new Set(categoryTags.map((v: string) => clean(v, 100)).filter(Boolean))];
    const type = arr(j.employment_type ?? j.employmentType ?? j.contract_type ?? j.type);
    const arrangement = clean(
      j.arrangement ?? j.work_arrangement ?? j.workArrangement ?? j.workplace_type ?? "",
      80,
    );
    const level = clean(j.level ?? j.experience_level ?? j.experienceLevel ?? "", 100);
    const salaryRange = clean(j.salary_range ?? j.salaryRange ?? "", 120);
    const metadataSummary = [
      "Listing details supplied by YubHub (not a full job description).",
      tags.length ? `Category/industry: ${tags.join(", ")}.` : "",
      arrangement ? `Work arrangement: ${arrangement}.` : "",
      level ? `Experience level: ${level}.` : "",
      salaryRange ? `Published salary range: ${salaryRange}.` : "",
      "Review the employer's original listing for full responsibilities, requirements, and application details.",
    ].filter(Boolean).join(" ");
    const job: any = {
      source: "YubHub",
      external_id: String(j.id ?? j.job_id ?? j.slug ?? url),
      title: clean(j.title ?? j.job_title ?? j.jobTitle, 250),
      company,
      location: location || clean(rawCountry, 200),
      raw_country: clean(j.country_name ?? j.countryName ?? j.country ?? "", 100),
      description: description || metadataSummary,
      url,
      type,
      tags,
      seniority: level,
      posted: j.first_seen ?? j.firstSeen ?? j.published_at ?? j.publishedAt ?? j.date_posted ?? null,
      salary_min: Number(j.salary_min ?? j.salaryMin) || null,
      salary_max: Number(j.salary_max ?? j.salaryMax) || null,
      currency: clean(j.salary_currency ?? j.salaryCurrency ?? j.currency ?? "", 10) || null,
      remote: /remote|hybrid/i.test(arrangement),
    };
    job.country = inferCountry(job.location, job.raw_country);
    job.is_remote = /remote/i.test(arrangement) || isRemoteJob(job);
    return job;
  }).filter((job: any) =>
    job.external_id && job.title && job.company && job.description &&
    job.url && isValidHttpUrl(job.url)
  );
}

async function saveJob(admin: any, job: any): Promise<string | null> {
  const externalId = clean(job.external_id || job.url, 500);

  if (!externalId || !job.title) return null;

  const now = new Date().toISOString();

  const existing = await admin
    .from("jobs")
    .select("id,country")
    .eq("source_name", job.source)
    .eq("source_job_id", externalId)
    .maybeSingle();

  if (existing.error) throw existing.error;

  const record = {
    title: job.title,
    job_title: job.title,

    employer: job.company || null,
    company_name: job.company || null,

    country: job.country || existing.data?.country || null,
    city: job.location || null,

    salary_min: job.salary_min,
    salary_max: job.salary_max,
    currency: job.currency,
    salary_currency: job.currency,

    employment_type: job.type.join(", ") || null,
    experience_level: job.seniority || null,

    description: job.description || null,
    skills: job.tags || [],

    source_name: job.source,
    source_job_id: externalId,

    source_url: isValidHttpUrl(job.source_listing_url) ? job.source_listing_url : job.url,
    apply_url: job.url,
    job_url: job.url,

    source_published_at: dateOrNull(job.posted),
    last_verified_at: now,
    last_seen_at: now,
    updated_at: now,

    is_remote: job.is_remote === true,
    status: "active",
  };

  if (existing.data?.id) {
    const { error } = await admin
      .from("jobs")
      .update(record)
      .eq("id", existing.data.id);

    if (error) throw error;

    return existing.data.id;
  }

  const inserted = await admin
    .from("jobs")
    .insert(record)
    .select("id")
    .single();

  if (!inserted.error && inserted.data?.id) {
    return inserted.data.id;
  }

  if (inserted.error?.code === "23505") {
    const retry = await admin
      .from("jobs")
      .select("id")
      .eq("source_name", job.source)
      .eq("source_job_id", externalId)
      .maybeSingle();

    if (retry.error || !retry.data?.id) {
      throw retry.error ?? inserted.error;
    }

    const { error } = await admin
      .from("jobs")
      .update(record)
      .eq("id", retry.data.id);

    if (error) throw error;

    return retry.data.id;
  }

  throw inserted.error;
}

async function hashSearchRateKey(identity: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(identity),
  );
  return Array.from(new Uint8Array(signature))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return json({ success: false, message: "Use POST." }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const anonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!supabaseUrl || !anonKey || !serviceKey) {
    return json({
      success: false,
      message: "Supabase server secrets are incomplete.",
    }, 500);
  }

  // Job search is public. A Supabase publishable API key is not a user JWT,
  // so only validate Authorization as a user session when it differs from
  // the request's API key. This supports both guest and signed-in searches.
  const authHeader = req.headers.get("Authorization") ?? "";
  const requestApiKey = req.headers.get("apikey") ?? "";
  let authenticatedUser: any = null;

  if (authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    const isApiKeyBearer = !!requestApiKey && bearerToken === requestApiKey;

    if (bearerToken && !isApiKeyBearer) {
      const userClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      });
      const { data: authData, error: authError } =
        await userClient.auth.getUser();

      if (authError || !authData.user) {
        return json({
          success: false,
          message: "Your session is invalid. Please refresh your sign-in and try again.",
        }, 401);
      }
      authenticatedUser = authData.user;
    }
  }

  let payload: any;

  try {
    payload = await req.json();
  } catch {
    return json({ success: false, message: "Invalid JSON body." }, 400);
  }

  const keyword = clean(payload.keyword, 120);
  const department = clean(payload.department, 120);
  const careerField = clean(payload.career_field, 100);
  const specialty = clean(payload.specialty, 120);
  const country = clean(payload.country ?? payload.location, 300);
  const workMode = clean(payload.work_mode, 40) || "Any Work Mode";
  const experience = clean(payload.experience, 50) || "Any Experience";
  const requestedAgeDays = Number.parseInt(String(payload.date_range_days ?? "28"), 10);
  const dateRangeDays = [1, 3, 7, 14, 28].includes(requestedAgeDays) ? requestedAgeDays : 28;
  const postedCutoffMs = Date.now() - dateRangeDays * 24 * 60 * 60 * 1000;
  const isWithinPostedRange = (job: any): boolean => {
    // A source may omit its publication date. For cached listings only,
    // use last_seen_at as a freshness check without presenting it as the
    // publication date to the user.
    const rawDate = job.posted ?? job.source_published_at ?? job.published_at ?? job.freshness_checked_at ?? null;
    if (!rawDate) return false;
    const normalizedDate = dateOrNull(rawDate);
    if (!normalizedDate) return false;
    const timestamp = new Date(normalizedDate).getTime();
    return Number.isFinite(timestamp) && timestamp >= postedCutoffMs && timestamp <= Date.now() + 24 * 60 * 60 * 1000;
  };
  const page = Math.max(1, Math.min(10000, Number.parseInt(String(payload.page ?? "1"), 10) || 1));
  const pageSize = Math.max(10, Math.min(200, Number.parseInt(String(payload.page_size ?? "20"), 10) || 20));

  if (!keyword) {
    return json({
      success: false,
      message: "Please enter a job keyword.",
    }, 400);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  let isTestAccount = false;
  if (authenticatedUser) {
    const { data, error: testAccountError } = await admin.rpc(
      "is_test_account_for_edge",
      { p_user_id: authenticatedUser.id },
    );
    if (testAccountError) {
      console.error("Test-account status lookup failed:", testAccountError);
      return json({
        success: false,
        message: "Could not verify account access. Please try again.",
      }, 500);
    }
    isTestAccount = data === true;
  }

  // Durable search abuse protection. Only an HMAC hash of the client IP/user
  // identity is stored in the private rate-limit table; raw IPs are never saved.
  const forwardedIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "";
  const clientIp = req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() || forwardedIp;
  const rateLimitChecks: Array<{ key: string; perMinute: number; perHour: number }> = [];
  if (clientIp) {
    rateLimitChecks.push({
      key: `ip:${clientIp}`,
      perMinute: authenticatedUser ? 60 : 12,
      perHour: authenticatedUser ? 600 : 120,
    });
  }
  if (authenticatedUser) {
    rateLimitChecks.push({
      key: `user:${authenticatedUser.id}`,
      perMinute: isTestAccount ? 60 : 30,
      perHour: isTestAccount ? 1000 : 300,
    });
  }

  for (const check of rateLimitChecks) {
    const keyHash = await hashSearchRateKey(check.key, serviceKey);
    const { data: limitData, error: limitError } = await admin.rpc(
      "consume_guest_search_rate_limit",
      {
        p_key_hash: keyHash,
        p_per_minute: check.perMinute,
        p_per_hour: check.perHour,
      },
    );
    if (limitError) {
      console.error("Search rate-limit check failed:", limitError);
      return json({
        success: false,
        code: "search_rate_limit_unavailable",
        message: "Search is temporarily unavailable. Please try again shortly.",
      }, 503);
    }
    const limit = Array.isArray(limitData) ? limitData[0] : limitData;
    if (!limit?.allowed) {
      const retryAfter = Math.max(1, Number(limit?.retry_after_seconds) || 60);
      return json({
        success: false,
        code: "search_rate_limited",
        message: "Too many searches. Please wait a moment and try again.",
        retry_after_seconds: retryAfter,
      }, 429);
    }
  }

  try {
    const { data: sources, error: sourceError } = await admin
      .from("job_sources")
      .select("name,source_url,source_type,sync_status,is_enabled,source_identity_status,source_class");

    if (sourceError) throw sourceError;

    // A public endpoint does not automatically grant commercial republication rights.
    // Never ingest a source whose registry explicitly requires written approval.
    const restrictedSources = (sources ?? []).filter((s: any) =>
      s.is_enabled !== true ||
      String(s.sync_status ?? "").toLowerCase() === "approval_required"
    );
    const approvalBlockedSources = restrictedSources.filter(
      (s: any) =>
        s.is_enabled === true &&
        String(s.sync_status ?? "").toLowerCase() === "approval_required",
    );
    const enabled = new Set(
      (sources ?? [])
        .filter((s: any) =>
          s.is_enabled === true &&
          String(s.sync_status ?? "").toLowerCase() !== "approval_required"
        )
        .map((s: any) => String(s.name).toLowerCase()),
    );

    const tasks: Promise<any>[] = [];
    const taskNames: string[] = [];
    const sourceErrors: string[] = approvalBlockedSources.map(
      (s: any) => `${clean(s.name, 200)} skipped: written approval for commercial republication is required`,
    );


    // USAJOBS is a U.S.-only federal vacancy source. Do not query it for
    // country-specific searches outside the United States.
    const normalizedRequestedCountries = country.split(/[;|]/).map((value) => normalizeSearchText(value)).filter(Boolean);
    const isUSSearch = !normalizedRequestedCountries.length || normalizedRequestedCountries.some((value) => ["usa", "us", "united states", "united states of america"].includes(value));
    const usaJobsKey = Deno.env.get("USAJOBS_API_KEY") ?? "";
    const usaJobsUserAgent = Deno.env.get("USAJOBS_USER_AGENT") ?? "";
    if (isUSSearch && [...enabled].some((name) => name.includes("usajobs"))) {
      if (!usaJobsKey || !usaJobsUserAgent) {
        sourceErrors.push("USAJOBS credentials are not configured in Supabase Secrets");
      } else {
        const usaUrl = new URL("https://data.usajobs.gov/api/search");
        usaUrl.searchParams.set("Keyword", keyword);
        usaUrl.searchParams.set("WhoMayApply", "Public");
        usaUrl.searchParams.set("Fields", "Full");
        usaUrl.searchParams.set("ResultsPerPage", "25");
        usaUrl.searchParams.set("Page", "1");
        tasks.push(fetchJson(usaUrl.toString(), {
          headers: {
            "Host": "data.usajobs.gov",
            "User-Agent": usaJobsUserAgent,
            "Authorization-Key": usaJobsKey,
          },
        }));
        taskNames.push("USAJOBS");
      }
    }

    // Sweden's Public Employment Service publishes a public JobSearch API.
    // Its job ads are CC0; query only on a user-initiated Sweden search.
    const isSwedenSearch = normalizedRequestedCountries.includes("sweden") || normalizedRequestedCountries.includes("sverige") || normalizedRequestedCountries.includes("se");

    // JobAd Links is a CC0, no-key search API and includes job-board ads
    // beyond Platsbanken. Its records link users to the original publisher.
    const isGermanySearch = !normalizedRequestedCountries.length || normalizedRequestedCountries.includes("germany") || normalizedRequestedCountries.includes("de");
    if (isGermanySearch && enabled.has("germany karriere.nrw open data")) {
      tasks.push(fetchKarriereNRWJobs(keyword));
      taskNames.push("Germany Karriere.NRW Open Data");
    }

    const isSpainSearch = !normalizedRequestedCountries.length || normalizedRequestedCountries.some((value) => ["spain", "es", "espana"].includes(value));
    if (isSpainSearch && enabled.has("spain ecyl open vacancies")) {
      tasks.push(fetchECYLJobs(keyword));
      taskNames.push("Spain ECYL Open Vacancies");
    }

    if (isSwedenSearch && enabled.has("sweden jobad links")) {
      const queries = [...new Set([keyword, ...keywordRoleAliases(keyword, department).slice(0, 2)])].slice(0, 3);
      for (const roleQuery of queries) {
        const jobLinksUrl = new URL("https://links.api.jobtechdev.se/joblinks");
        jobLinksUrl.searchParams.set("q", roleQuery);
        jobLinksUrl.searchParams.set("sort", "pubdate-desc");
        jobLinksUrl.searchParams.set("limit", "100");
        jobLinksUrl.searchParams.set("offset", "0");
        jobLinksUrl.searchParams.set("published-after", new Date(postedCutoffMs).toISOString().slice(0, 19));
        tasks.push(fetchJson(jobLinksUrl.toString()));
        taskNames.push("Sweden JobAd Links");
      }
    }

    if (isSwedenSearch && enabled.has("sweden platsbanken")) {
      const swedenUrl = new URL("https://jobsearch.api.jobtechdev.se/search");
      swedenUrl.searchParams.set("q", keyword);
      swedenUrl.searchParams.set("limit", "50");
      swedenUrl.searchParams.set("offset", "0");
      tasks.push(fetchJson(swedenUrl.toString(), {
        headers: { Accept: "application/json" },
      }));
      taskNames.push("Sweden Platsbanken");
    }

    // NAV permits republication under its API terms; production requires a registered consumer's private JWT.
    if (enabled.has("norway arbeidsplassen nav")) {
      tasks.push(fetchNAVJobs(keyword));
      taskNames.push("Norway Arbeidsplassen NAV");
    }

    // Stripe publishes public vacancies through Greenhouse's Job Board API.
    if (enabled.has("greenhouse - stripe")) {
      tasks.push(fetchGreenhouseStripeJobs(keyword));
      taskNames.push("Greenhouse - Stripe");
    }

    // Spotify publishes its own open postings through Lever's public postings API.
    // Use the employer's canonical hosted listing URL; never rewrite the application link.
    if (enabled.has("lever - spotify")) {
      tasks.push(fetchJson("https://api.lever.co/v0/postings/spotify?mode=json"));
      taskNames.push("Lever - Spotify");
    }

    if (enabled.has("himalayas")) {
      // Search the exact phrase plus professional synonyms; one literal query
      // misses jobs published under local or industry-specific titles.
      const roleQueries = [...new Set([keyword, ...keywordRoleAliases(keyword, department).slice(0, 3)])].slice(0, 4);
      for (const roleQuery of roleQueries) {
        const himalayasUrl = new URL("https://himalayas.app/jobs/api/search");
        himalayasUrl.searchParams.set("q", roleQuery);
        himalayasUrl.searchParams.set("sort", "recent");
        himalayasUrl.searchParams.set("page", "1");
        if (country && ["remote", "remote work", "worldwide", "anywhere", "global"].includes(normalizeSearchText(country))) {
          himalayasUrl.searchParams.set("worldwide", "true");
        } else if (country) {
          himalayasUrl.searchParams.set("country", country);
        }
        tasks.push(fetchJson(himalayasUrl.toString()));
        taskNames.push("Himalayas");
      }
    }

    if (enabled.has("jobicy")) {
      tasks.push(fetchJobicyJobs(keyword, country));
      taskNames.push("Jobicy");
    }

    if (enabled.has("arbeitnow")) {
      // Arbeitnow is paginated and newest-first. Expand the number of pages
      // according to the selected freshness window so broader searches do not
      // stop after an arbitrary first five pages.
      const sourcePageCount = dateRangeDays >= 28 ? 5 : dateRangeDays >= 14 ? 4 : dateRangeDays >= 7 ? 3 : dateRangeDays >= 3 ? 2 : 1;
      for (const sourcePage of Array.from({ length: sourcePageCount }, (_, i) => i + 1)) {
        tasks.push(fetchJson(
          `https://www.arbeitnow.com/api/job-board-api?page=${sourcePage}`,
        ));
        taskNames.push("Arbeitnow");
      }
    }

    if (enabled.has("remote ok")) {
      tasks.push(fetchJson("https://remoteok.com/api"));
      taskNames.push("Remote OK");
    }

    if (enabled.has("yubhub")) {
      const recreationFamily = /\b(recreation|leisure|activities|guest activities|sports and recreation|spa and recreation|wellness manager|entertainment manager|animation manager)\b/i.test(normalizeSearchText(keyword));
      const roleQueries = recreationFamily
        ? ["recreation", "leisure", "activities", "spa"]
        : [keyword, ...keywordRoleAliases(keyword, department).slice(0, 5)];
      for (const roleQuery of [...new Set(roleQueries)].slice(0, 5)) {
        const url = new URL("https://api.yubhub.co/search");
        url.searchParams.set("q", roleQuery);
        url.searchParams.set("page", "1");
        url.searchParams.set("perPage", "50");
        tasks.push(fetchJson(url.toString()));
        taskNames.push("YubHub");
      }
    }

    if (enabled.has("accor careers")) {
      const roleQueries = [...new Set([keyword, ...keywordRoleAliases(keyword, department).slice(0, 4)])].slice(0, 5);
      for (const roleQuery of roleQueries) {
        tasks.push(fetchAccorSearch(roleQuery, country));
        taskNames.push("Accor Careers");
      }
    }

    if (enabled.has("marriott careers")) {
      const roleQueries = [...new Set([keyword, ...keywordRoleAliases(keyword, department).slice(0, 6)])].slice(0, 7);
      for (const roleQuery of roleQueries) {
        const url = new URL("https://ejwl.fa.us2.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions");
        url.searchParams.set("onlyData", "true");
        url.searchParams.set("expand", "requisitionList.secondaryLocations");
        const finderParts = ["siteNumber=CX", "limit=50", "offset=0", "sortBy=POSTING_DATES_DESC"];
        const safeKeyword = roleQuery.replace(/[";]/g, " ").slice(0, 100);
        if (safeKeyword) finderParts.push(`keyword="${safeKeyword}"`);
        if (country && !["remote", "remote work", "worldwide", "anywhere", "global", "all countries"].includes(normalizeSearchText(country))) {
          finderParts.push(`location="${country.replace(/[";]/g, " ").slice(0, 100)}"`);
        }
        url.searchParams.set("finder", "findReqs;" + finderParts.join(","));
        tasks.push(fetchJson(url.toString()));
        taskNames.push("Marriott Careers");
      }
    }

    if (enabled.has("hilton careers")) {
      const roleQueries = [...new Set([keyword, ...keywordRoleAliases(keyword, department).slice(0, 2)])].slice(0, 3);
      for (const roleQuery of roleQueries) {
        const url = new URL("https://efet.fa.us2.oraclecloud.com/hcmRestApi/resources/latest/recruitingCEJobRequisitions");
        url.searchParams.set("onlyData", "true");
        url.searchParams.set("expand", "requisitionList.secondaryLocations");
        const finderParts = ["siteNumber=CX_1009", "limit=50", "offset=0", "sortBy=POSTING_DATES_DESC"];
        const safeKeyword = roleQuery.replace(/[";]/g, " ").slice(0, 100);
        if (safeKeyword) finderParts.push(`keyword="${safeKeyword}"`);
        if (country && !["remote", "remote work", "worldwide", "anywhere", "global", "all countries"].includes(normalizeSearchText(country))) {
          finderParts.push(`location="${country.replace(/[";]/g, " ").slice(0, 100)}"`);
        }
        url.searchParams.set("finder", "findReqs;" + finderParts.join(","));
        tasks.push(fetchJson(url.toString()));
        taskNames.push("Hilton Careers");
      }
    }

    // Ashby public posting feeds are employer-specific. Only query a board
    // after its individual registry row has been explicitly enabled/reviewed.
    for (const row of sources ?? []) {
      const sourceName = clean(row.name, 200);
      if (row.is_enabled !== true || !sourceName.toLowerCase().startsWith("ashby - ")) continue;
      try {
        const boardUrl = new URL(String(row.source_url ?? ""));
        if (boardUrl.hostname.toLowerCase() !== "jobs.ashbyhq.com") {
          sourceErrors.push(`${sourceName} has an invalid board URL`);
          continue;
        }
        const boardSlug = boardUrl.pathname.split("/").filter(Boolean).pop();
        if (!boardSlug) {
          sourceErrors.push(`${sourceName} has no board identifier`);
          continue;
        }
        const apiUrl = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(boardSlug)}`;
        tasks.push(fetchJson(apiUrl));
        taskNames.push(sourceName);
      } catch {
        sourceErrors.push(`${sourceName} has an invalid board URL`);
      }
    }


    const fixedEmployerSources = new Set(["greenhouse - stripe", "lever - spotify"]);
    for (const row of sources ?? []) {
      const sourceName = clean(row.name, 200), sourceType = String(row.source_type ?? "").toLowerCase();
      if (row.is_enabled !== true || !["employer_ats","company_careers"].includes(sourceType) || fixedEmployerSources.has(sourceName.toLowerCase())) continue;
      if (String(row.sync_status ?? "").toLowerCase() === "approval_required") continue;
      const boardUrl = clean(row.source_url, 1000); if (!isValidHttpUrl(boardUrl)) continue;
      const host = new URL(boardUrl).hostname.toLowerCase().replace(/^www\./, "");
      const supported = ["boards.greenhouse.io","job-boards.greenhouse.io","job-boards.eu.greenhouse.io","jobs.lever.co","jobs.eu.lever.co","jobs.ashbyhq.com","apply.workable.com","jobs.smartrecruiters.com","careers.smartrecruiters.com"].includes(host) || host.endsWith(".recruitee.com");
      if (!supported) continue;
      tasks.push(fetchRegisteredEmployerJobs(row)); taskNames.push("Registered ATS: " + sourceName);
    }

    const results = await Promise.allSettled(tasks);

    const rawJobs: any[] = [];
    const successfulSources = new Set<string>();
    const sourceDiagnostics: any[] = approvalBlockedSources.map((source: any) => ({
      source: clean(source.name, 200),
      status: "approval_required",
      fetched_count: 0,
      normalized_count: 0,
    }));

    results.forEach((result, index) => {
      const source = taskNames[index];

      if (result.status === "rejected") {
        const reason = result.reason instanceof Error
          ? clean(result.reason.message, 160)
          : "request failed";
        sourceErrors.push(`${source} feed unavailable: ${reason}`);
        sourceDiagnostics.push({
          source,
          status: "request_failed",
          fetched_count: 0,
          normalized_count: 0,
          error: reason,
        });
        return;
      }

      successfulSources.add(source);

      const value = result.value;
      const fetchedCount = Array.isArray(value)
        ? value.length
        : Array.isArray(value?.jobs)
        ? value.jobs.length
        : Array.isArray(value?.data)
        ? value.data.length
        : Array.isArray(value?.results)
        ? value.results.length
        : null;
      const beforeNormalize = rawJobs.length;

      try {
        if (source === "Germany Karriere.NRW Open Data") {
          rawJobs.push(...normalizeKarriereNRW(value));
        } else if (source === "Spain ECYL Open Vacancies") {
          rawJobs.push(...normalizeECYL(value));
        } else if (source === "Sweden JobAd Links") {
          rawJobs.push(...normalizeSwedenJobAdLinks(value));
        } else if (source === "Sweden Platsbanken") {
          rawJobs.push(...normalizeSwedenJobTech(value));
        } else if (source === "USAJOBS") {
          rawJobs.push(...normalizeUSAJobs(value));
        } else if (source === "Greenhouse - Stripe") {
          rawJobs.push(...normalizeGreenhouseStripe(value));
        } else if (source === "Norway Arbeidsplassen NAV") {
          rawJobs.push(...normalizeNAVFeed(value));
        } else if (source === "Accor Careers") {
          rawJobs.push(...normalizeAccorJobs(value));
        } else if (source === "Marriott Careers") {
          rawJobs.push(...normalizeMarriottJobs(value));
        } else if (source === "Hilton Careers") {
          rawJobs.push(...normalizeHiltonJobs(value));
        } else if (source.startsWith("Registered ATS: ")) {
          rawJobs.push(...(Array.isArray(value) ? value : []));
        } else if (source === "Lever - Spotify") {
          rawJobs.push(...normalizeLeverSpotify(value));
        } else if (source === "Himalayas") {
          rawJobs.push(...normalizeHimalayas(value, country));
        } else if (source === "Jobicy") {
          // Validate every returned listing against its own declared location.
          // The API's geo parameter can return regional / multi-country matches.
          rawJobs.push(...normalizeJobicy(value));
        } else if (source === "Arbeitnow") {
          rawJobs.push(...normalizeArbeitnow(value));
        } else if (source === "Remote OK") {
          rawJobs.push(...normalizeRemoteOk(value));
        } else if (source === "YubHub") {
          rawJobs.push(...normalizeYubHub(value));
        } else if (source.toLowerCase().startsWith("ashby - ")) {
          rawJobs.push(...normalizeAshby(value, source));
        }

        const normalizedCount = rawJobs.length - beforeNormalize;
        sourceDiagnostics.push({
          source,
          status: normalizedCount > 0 ? "jobs_found" : "no_usable_jobs",
          fetched_count: fetchedCount,
          normalized_count: normalizedCount,
        });
      } catch {
        sourceErrors.push(`${source} returned invalid data`);
        sourceDiagnostics.push({
          source,
          status: "invalid_response",
          fetched_count: fetchedCount,
          normalized_count: 0,
        });
      }
    });

    const unique = new Map<string, any>();

    for (const job of rawJobs) {
      if (!job.title || !isValidHttpUrl(job.url)) {
        continue;
      }

      job.country = inferCountry(job.location, job.raw_country) || job.country || null;
      job.is_remote = isRemoteJob(job);

      const key = `${job.source}:${job.external_id || job.url}`;

      if (!unique.has(key)) {
        unique.set(key, job);
      }
    }

    // Load moderation blocks before returning live-feed results. A suspended
    // source listing must stay excluded even if the upstream feed republishes it.
    const { data: suspendedRows, error: suspendedError } = await admin
      .from("jobs")
      .select("source_name,source_job_id,source_url,apply_url,job_url")
      .eq("moderation_status", "suspended")
      .limit(10000);
    if (suspendedError) throw new Error("Job moderation check is temporarily unavailable.");

    // Exclude links already confirmed as missing or unusable, even if a live
    // provider feed has not yet removed the stale vacancy.
    const { data: invalidLinkRows, error: invalidLinkError } = await admin
      .from("jobs")
      .select("source_name,source_job_id,source_url,apply_url,job_url")
      .in("apply_link_status", ["not_found", "dead", "blocked", "error"])
      .limit(10000);
    if (invalidLinkError) throw new Error("Job link validation check is temporarily unavailable.");

    const blockedRows = [...(suspendedRows ?? []), ...(invalidLinkRows ?? [])];
    const blockedSourceIds = new Set(blockedRows
      .filter((row: any) => row.source_name && row.source_job_id)
      .map((row: any) => `${String(row.source_name).toLowerCase()}:${String(row.source_job_id).toLowerCase()}`));
    const normalizeJobUrl = (value: unknown) => {
      try {
        const u = new URL(String(value ?? ""));
        let path = u.pathname.toLowerCase();
        while (path.endsWith("/")) path = path.slice(0, -1);
        return `${u.hostname.toLowerCase()}${path}`;
      } catch { return ""; }
    };
    const blockedUrls = new Set(blockedRows
      .flatMap((row: any) => [row.source_url,row.apply_url,row.job_url])
      .map(normalizeJobUrl).filter(Boolean));

    let matchedJobs = [...unique.values()]
      .map((job) => ({ ...job, _relevance: keywordRelevance(job, keyword, department) }))
      // Require a real employer, usable listing details, original application
      // URL, and a meaningful location unless the listing is explicitly remote.
      .filter((job) => {
        const sourceId = job.source && job.external_id
          ? `${String(job.source).toLowerCase()}:${String(job.external_id).toLowerCase()}`
          : "";
        const blocked = (sourceId && blockedSourceIds.has(sourceId)) || blockedUrls.has(normalizeJobUrl(job.url));
        return !blocked &&
          Boolean(job.title && job.company && job.description &&
            job.url && isValidHttpUrl(job.url) &&
            ((job.location && normalizeSearchText(job.location) !== "not specified") || job.is_remote)) &&
          job._relevance > 0 &&
          isWithinPostedRange(job) &&
          countryMatch(job, country) &&
          workModeMatch(job, workMode) &&
          experienceMatch(job, experience);
      });

    // Always combine fresh provider results with the verified local job index.
    // Previously the database was consulted only when live matching returned
    // exactly zero jobs; one live result therefore hid hundreds of cached matches.
    // Read recent active records in bounded pages to cover the whole searchable index.
    let usingCachedFallback = false;
    const cacheCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const publishedCutoff = new Date(postedCutoffMs).toISOString();
    const cacheSelect = "id,title,job_title,employer,company_name,country,city,source_name,source_url,apply_url,job_url,source_job_id,is_remote,employment_type,experience_level,skills,source_published_at,last_seen_at" + (workMode === "Any Work Mode" ? "" : ",description");
    // Keep the cache scan bounded and lightweight. Full descriptions are fetched
    // only for the final page of up to 200 matched listings below.
    const cachePages = await Promise.all(
      [0, 1000].map((offset) =>
        admin.from("jobs")
          .select(cacheSelect)
          .eq("status", "active")
          .eq("moderation_status", "clear")
          .not("description", "is", null)
          .neq("description", "")
          .gte("last_seen_at", cacheCutoff)
          .or(
            `and(source_published_at.gte.${publishedCutoff},source_published_at.lte.${new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()}),and(source_published_at.is.null,last_seen_at.gte.${publishedCutoff})`,
          )
          .order("source_published_at", { ascending: false, nullsFirst: false })
          .range(offset, offset + 999)
      )
    );
    const cacheErrors = cachePages.filter((page: any) => page.error);
    if (cacheErrors.length) {
      console.error("Job index lookup failed:", cacheErrors.map((page: any) => page.error));
      sourceErrors.push("Some saved job-index pages could not be loaded");
    }
    const cachedRows = cachePages.flatMap((page: any) => page.data ?? []);
    // Cached records must obey the same source registry policy as live feeds.
    // Otherwise a source disabled for legal, quality, or operational reasons
    // can continue leaking old rows into search results.
    const restrictedSourceNames = new Set(
      restrictedSources.map((source: any) => normalizeSearchText(source.name)),
    );
    const cachedSourceAliases: Record<string, string> = {
      "usajobs": "united states usajobs",
    };
    const isRestrictedCachedSource = (sourceValue: unknown): boolean => {
      let sourceName = normalizeSearchText(sourceValue);
      sourceName = sourceName.replace(/^registered ats\s+/, "");
      sourceName = cachedSourceAliases[sourceName] ?? sourceName;
      return restrictedSourceNames.has(sourceName);
    };
    const cachedJobs = cachedRows.map((row: any) => {
      const cached: any = {
        id: row.id,
        source: clean(row.source_name, 100),
        external_id: clean(row.source_job_id, 500),
        title: clean(row.title || row.job_title, 250),
        company: clean(row.employer || row.company_name, 200),
        location: clean([row.city, row.country].filter(Boolean).join(", "), 200),
        country: clean(row.country, 100) || null,
        _has_description: true,
        url: clean(row.apply_url || row.job_url || row.source_url, 1000),
        type: arr(row.employment_type),
        tags: arr(row.skills),
        seniority: clean(row.experience_level, 100),
        posted: row.source_published_at ?? null,
        source_published_at: row.source_published_at ?? null,
        freshness_checked_at: row.source_published_at ?? row.last_seen_at ?? null,
        is_remote: row.is_remote === true,
        description: workMode === "Any Work Mode" ? "" : clean(row.description, 5000),
        _cached_id: row.id,
      };
      cached._relevance = keywordRelevance(cached, keyword, department);
      return cached;
    });
    const cachedMatches = cachedJobs.filter((job: any) => {
      const sourceId = job.source && job.external_id
        ? `${String(job.source).toLowerCase()}:${String(job.external_id).toLowerCase()}`
        : "";
      const blocked = (sourceId && blockedSourceIds.has(sourceId)) ||
        blockedUrls.has(normalizeJobUrl(job.url));
      return !blocked &&
        !isRestrictedCachedSource(job.source) &&
        Boolean(job.title && job.company && job._has_description &&
          job.url && isValidHttpUrl(job.url) &&
          ((job.location && normalizeSearchText(job.location) !== "not specified") || job.is_remote)) &&
        job._relevance > 0 &&
        isWithinPostedRange(job) &&
        countryMatch(job, country) &&
        workModeMatch(job, workMode) &&
        experienceMatch(job, experience);
    });
    usingCachedFallback = matchedJobs.length === 0 && cachedMatches.length > 0;
    matchedJobs = [...matchedJobs, ...cachedMatches];

    // Merge cross-source copies using normalized title, employer, and canonical
    // country when available; otherwise use a cleaned location. This prevents
    // "Germany", "Germany Office", and "Berlin, Germany" duplicates while
    // preserving same-title roles in different countries.
    const deduplicated = new Map<string, any>();
    const seenListingIdentities = new Set<string>();
    for (const job of matchedJobs) {
      // First suppress repeated rows that point to the exact same stored job
      // or the same source-native listing identifier.
      const stableIdentity = job._cached_id || job.id
        ? "job:" + String(job._cached_id || job.id)
        : job.source && job.external_id
        ? "source:" + normalizeSearchText(job.source) + ":" + normalizeSearchText(job.external_id)
        : "";
      if (stableIdentity && seenListingIdentities.has(stableIdentity)) continue;
      if (stableIdentity) seenListingIdentities.add(stableIdentity);

      const canonicalTitle = normalizeSearchText(job.title);
      const canonicalCompany = normalizeSearchText(job.company);
      const explicitCountry = job.country
        ? normalizeSearchText(normalizeCountry(String(job.country)) || String(job.country))
        : normalizeSearchText(inferCountry(String(job.location ?? "")) ?? "");
      const locationParts = String(job.location ?? "").split(/[,;|/]/)
        .map((part: string) => normalizeSearchText(part)).filter(Boolean);
      // Keep city-level distinctions even when a country is known. A country-only
      // key incorrectly collapses separate requisitions in Berlin and Munich.
      const canonicalLocationParts = [...new Set([
        explicitCountry,
        ...locationParts.filter((part) =>
          !/^(remote|hybrid|on site|onsite|office|worldwide|global)$/i.test(part)
        ),
      ].filter(Boolean))].sort();
      const canonicalLocation = canonicalLocationParts.length >= 5
        ? "multi-country:" + canonicalLocationParts.join("|")
        : canonicalLocationParts.join("|");
      const key = [canonicalTitle, canonicalCompany, canonicalLocation].join("|");
      const previous = deduplicated.get(key);
      const jobPosted = new Date(job.posted ?? job.source_published_at ?? 0).getTime() || 0;
      const previousPosted = previous ? (new Date(previous.posted ?? previous.source_published_at ?? 0).getTime() || 0) : 0;
      if (!previous || jobPosted > previousPosted || (jobPosted === previousPosted && job._relevance > previous._relevance)) {
        deduplicated.set(key, job);
      }
    }

    const filtered = [...deduplicated.values()]
      .sort((a, b) => {
        return (b._relevance - a._relevance) ||
          ((new Date(b.posted ?? b.source_published_at ?? 0).getTime() || 0) -
           (new Date(a.posted ?? a.source_published_at ?? 0).getTime() || 0));
      })
      .slice(0, 200);

    // Hydrate only the cached listings that survived ranking. The final result cap is 200.
    // This avoids retaining thousands of multi-kilobyte descriptions in Edge memory.
    // retaining thousands of multi-kilobyte descriptions in Edge memory.
    const cachedIds = filtered
      .filter((job: any) => job._cached_id)
      .map((job: any) => job._cached_id);
    if (cachedIds.length) {
      const descriptionPages = await Promise.all(
        Array.from({ length: Math.ceil(cachedIds.length / 100) }, (_, index) =>
          admin.from("jobs")
            .select("id,description")
            .in("id", cachedIds.slice(index * 100, (index + 1) * 100))
        ),
      );
      const descriptionErrors = descriptionPages.filter((page: any) => page.error);
      if (descriptionErrors.length) {
        console.error("Matching job description lookup failed:", descriptionErrors.map((page: any) => page.error));
        sourceErrors.push("Some saved job details could not be loaded");
        for (let index = filtered.length - 1; index >= 0; index--) {
          if (filtered[index]._cached_id) filtered.splice(index, 1);
        }
      } else {
        const descriptions = new Map(
          descriptionPages.flatMap((page: any) => page.data ?? [])
            .map((row: any) => [row.id, clean(row.description, 5000)]),
        );
        for (let index = filtered.length - 1; index >= 0; index--) {
          const job = filtered[index];
          if (!job._cached_id) continue;
          job.description = descriptions.get(job._cached_id) ?? "";
          if (!job.description) filtered.splice(index, 1);
        }
      }
    }

    const normalized: any[] = [];

    // Store in small concurrent batches instead of waiting for two database
    // round-trips per listing sequentially. This keeps broad searches responsive
    // without flooding PostgREST with hundreds of simultaneous writes.
    for (let batchStart = 0; batchStart < filtered.length; batchStart += 8) {
      const batch = filtered.slice(batchStart, batchStart + 8);
      const saved = await Promise.allSettled(batch.map(async (job) => {
        if (job._cached_id) return { ...job, id: job._cached_id };
        const id = await saveJob(admin, job);
        return id ? { ...job, id } : null;
      }));
      saved.forEach((result, index) => {
        if (result.status === "fulfilled" && result.value) {
          normalized.push(result.value);
        } else if (result.status === "rejected") {
          const job = batch[index];
          console.error("Job storage error:", job?.source, result.reason);
          sourceErrors.push(`Could not store a listing from ${job?.source || "a source"}`);
        }
      });
    }

    // Searching is always open and must never consume a free opportunity.
    // Claims are recorded only when the user explicitly saves/claims a job.
    let usedCount = 0;
    let hasSubscription = false;

    if (authenticatedUser) {
      const { count, error: usageError } = await admin
        .from("free_opportunity_claims")
        .select("job_id", { count: "exact", head: true })
        .eq("user_id", authenticatedUser.id);
      if (usageError) throw usageError;
      usedCount = count ?? 0;

      const { data: activeSubscriptions, error: subscriptionError } = await admin
        .from("subscriptions")
        .select("status,current_period_end")
        .eq("user_id", authenticatedUser.id)
        .in("status", ["active", "trialing"])
        .limit(10);
      if (subscriptionError) throw subscriptionError;

      hasSubscription = (activeSubscriptions ?? []).some((s: any) =>
        !s.current_period_end || new Date(s.current_period_end).getTime() > Date.now()
      );
    }

    const total = normalized.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const from = total ? (safePage - 1) * pageSize : 0;
    const pageJobs = normalized.slice(from, from + pageSize);
    const visible = pageJobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      country: job.country,
      is_remote: job.is_remote,
      relevance_score: job._relevance,
      posted_at: dateOrNull(job.posted ?? job.source_published_at),
      date_status: job.posted ?? job.source_published_at
        ? "published_date_available"
        : job._cached_id && job.freshness_checked_at
        ? "recently_verified_date_unknown"
        : "date_unavailable",
      apply_url: job.url,
      source_url: job.url,
      description: job.description,
      url: job.url,
      type: job.type,
      source: job.source === "YubHub"
        ? "Data by YubHub (https://yubhub.co)"
        : job.source,
    }));

    const remaining = !authenticatedUser
      ? null
      : hasSubscription || isTestAccount === true
      ? -1
      : Math.max(0, 5 - usedCount);
    const accessReason = !authenticatedUser
      ? "guest_preview"
      : hasSubscription
      ? "subscription"
      : isTestAccount === true
      ? "test_account"
      : "free_limit";
    
    const sourceList = [...successfulSources];

    return json({
      success: true,
      keyword,
      career_field: careerField,
      department,
      specialty,
      country,
      work_mode: workMode,
      experience,
      date_range_days: dateRangeDays,
      sort_by: "relevance",
      total,
      page: safePage,
      page_size: pageSize,
      total_pages: totalPages,
      from: total ? from + 1 : 0,
      to: total ? from + visible.length : 0,
      jobs: visible,

      // Backward-compatible list of feeds that returned an HTTP response.
      sources: sourceList,

      // Distinguish successful HTTP responses from feeds with usable jobs.
      source_diagnostics: sourceDiagnostics,

      remaining_free: remaining,
      access: accessReason,

      message: visible.length
        ? "Jobs retrieved successfully"
        : "No available opportunities were found for this search. Searching is free; the five-opportunity limit applies only to saving or tracking.",

      warnings: [
        ...new Set(sourceErrors),
        ...(usingCachedFallback ? ["Showing recently verified saved listings because live sources returned no matching jobs."] : []),
      ].slice(0, 4),
    });
  } catch (error) {
    console.error("smooth-endpoint error:", error);

    return json({
      success: false,
      message: error instanceof Error
        ? error.message
        : "Job search failed.",
    }, 500);
  }
});