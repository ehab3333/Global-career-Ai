import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://global-career-ai.vercel.app",
]);

function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  const allowOrigin = allowedOrigins.has(origin) ? origin : "https://global-career-ai.vercel.app";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
}

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: buildCorsHeaders(req),
  });

const clean = (value: unknown, max = 300): string =>
  String(value ?? "").trim().slice(0, max);

const stripHtml = (value: unknown, max = 4000): string =>
  String(value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);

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
  if (!value) return null;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};

function normalizeSearchText(value: unknown): string {
  return String(value ?? "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[’']/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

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
  "uae": "United Arab Emirates",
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
  "مصر": "Egypt",
  "السعودية": "Saudi Arabia",
  "الإمارات": "United Arab Emirates",
  "الإمارات العربية المتحدة": "United Arab Emirates",
  "الكويت": "Kuwait",
  "قطر": "Qatar",
  "البحرين": "Bahrain",
  "عمان": "Oman",
  "الأردن": "Jordan",
  "لبنان": "Lebanon",
  "العراق": "Iraq",
  "سوريا": "Syria",
  "اليمن": "Yemen",
  "فلسطين": "Palestine",
  "المغرب": "Morocco",
  "تونس": "Tunisia",
  "الجزائر": "Algeria",
  "ليبيا": "Libya",
  "السودان": "Sudan",
  "نيجيريا": "Nigeria",
  "كينيا": "Kenya",
  "جنوب أفريقيا": "South Africa",
  "الهند": "India",
  "الصين": "China",
  "اليابان": "Japan",
  "ألمانيا": "Germany",
  "فرنسا": "France",
  "إسبانيا": "Spain",
  "إيطاليا": "Italy",
  "المملكة المتحدة": "UK",
  "الولايات المتحدة": "USA",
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

const canonicalCountryNames = [
  "Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria",
  "Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan",
  "Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia",
  "Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Republic of the Congo","Democratic Republic of the Congo",
  "Côte d'Ivoire","Costa Rica","Croatia","Cuba","Cyprus","Czechia","Denmark","Djibouti","Dominica","Dominican Republic",
  "Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland",
  "France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea",
  "Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq",
  "Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait",
  "Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg",
  "Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico",
  "Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru",
  "Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman",
  "Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal",
  "Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","Sao Tome and Principe",
  "Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia",
  "South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria",
  "Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Turkey",
  "Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu",
  "Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"
];

for (const name of canonicalCountryNames) {
  countryAliases[normalizeSearchText(name)] = name;
}

Object.assign(countryAliases, {
  "united states of america": "USA",
  "us": "USA",
  "u s": "USA",
  "united states": "USA",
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
  "osterreich": "Austria",
  "espana": "Spain",
  "日本": "Japan",
  "中国": "China",
  "대한민국": "South Korea",
  "한국": "South Korea",
  "مصر": "Egypt",
  "turkiye": "Turkey",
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
  "witney": "UK",
  "chichester": "UK",
  "reading": "UK",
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
  "jülich": "Germany",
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
  "dübendorf": "Switzerland",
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
  "siegen": "Germany",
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

  const regionCheck = normalizeSearchText(value).replace(/\bsouth africa\b/g, " ");
  if (/\b(europe|emea|latam|apac|latin america|north america|south america|asia pacific|asia|middle east|africa|worldwide|anywhere|global|multiple countries|multiple locations|various locations)\b/.test(regionCheck)) {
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

    const embedded = aliases.find((alias) =>
      part === alias || part.startsWith(alias + " ") || part.endsWith(" " + alias)
    );
    if (embedded) countries.add(countryAliases[embedded]);
  }

  return countries.size === 1 ? [...countries][0] : null;
}

function isRemoteJob(job: any): boolean {
  const location = clean(job.location, 200).toLowerCase();
  const title = clean(job.title, 250).toLowerCase();

  if (job.source === "Jobicy") return true;
  if (job.remote === true) return true;

  if (
    /(^|[^a-z])remote([^a-z]|$)|anywhere|home[- ]based|homeoffice|home office|work from home|fully remote|remote[- ]first|remote job|poste à distance|télétravail|travail à distance/i
      .test(`${title} ${location}`)
  ) {
    return true;
  }

  return false;
}

function keywordRoleAliases(keyword: string): string[] {
  const q = normalizeSearchText(keyword);
  const groups: [RegExp, string[]][] = [
    [/\b(product manager|product management|product owner|product lead)\b/, ["product manager", "product management", "product owner", "product lead"]],
    [/\b(software engineer|software developer|software development)\b/, ["software engineer", "software developer", "software development"]],
    [/\b(front end|frontend developer|frontend engineer)\b/, ["frontend", "front end", "front end developer", "frontend developer", "frontend engineer"]],
    [/\b(back end|backend developer|backend engineer)\b/, ["backend", "back end", "back end developer", "backend developer", "backend engineer"]],
    [/\b(data analyst|data analysis)\b/, ["data analyst", "data analysis", "business data analyst"]],
    [/\b(data scientist|data science)\b/, ["data scientist", "data science"]],
    [/\b(spa therapist|spa therapy|massage therapist|massage therapy|licensed massage therapist|sports massage therapist|masseur|masseuse)\b/, ["licensed massage therapist","sports massage therapist","spa therapist","spa therapy","massage therapist","massage therapy","masseur","masseuse","beauty therapist","wellness therapist","clinical massage therapist"]],
    [/\b(chef|cook|head chef|sous chef|pastry chef)\b/, ["chef","cook","head chef","sous chef","pastry chef","line cook","commis chef"]],
    [/\b(housekeeping|housekeeper|room attendant)\b/, ["housekeeping","housekeeper","room attendant","executive housekeeper","housekeeping supervisor"]],
    [/\b(front desk|receptionist|reception)\b/, ["front desk","receptionist","reception","guest service agent","front office agent"]],
    [/\b(waiter|waitress|server|food and beverage)\b/, ["waiter","waitress","server","food and beverage","f&b attendant","restaurant server"]],
    [/\b(maintenance technician|maintenance engineer|technician)\b/, ["maintenance technician","maintenance engineer","technician","facilities technician"]],
    [/\b(sales representative|sales executive|business development)\b/, ["sales representative","sales executive","business development","account executive","sales manager"]],
    [/\b(nurse|registered nurse|nursing)\b/, ["nurse","registered nurse","staff nurse","nursing","clinical nurse"]],
    [/\b(teacher|educator|instructor)\b/, ["teacher","educator","instructor","school teacher","classroom teacher"]],
    [/\b(driver|delivery driver|chauffeur)\b/, ["driver","delivery driver","chauffeur","truck driver","bus driver"]],
    [/\b(project manager|project management)\b/, ["project manager", "project management", "project lead"]],
    [/\b(operations manager|operations management)\b/, ["operations manager", "operations management", "operations lead"]],
    [/\b(marketing manager|digital marketing)\b/, ["marketing manager", "digital marketing", "marketing specialist"]],
    [/\b(customer success|client success)\b/, ["customer success", "client success"]],
    [/\b(customer service|customer support)\b/, ["customer service", "customer support", "customer care"]],
    [/\b(hotel manager|hospitality manager)\b/, ["hotel manager", "hospitality manager", "hotel operations manager"]],
    [/\b(accountant|accounting)\b/, ["accountant", "accounting", "financial accountant"]],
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
  for (const [pattern, aliases] of groups) {
    if (pattern.test(q)) return aliases.map((alias) => normalizeSearchText(alias)).sort((a, b) => b.length - a.length);
  }
  return [];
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
  return aliases[normalized] ?? normalized.replace(/\s+/g, "-");
}

function jobicySearchTag(keyword: string): string {
  const query = normalizeSearchText(keyword);
  if (/\b(recreation|leisure|activities|guest activities|sports and recreation|spa and recreation|wellness manager|entertainment manager|animation manager)\b/.test(query)) {
    return 'recreation,leisure,activities,"spa and recreation","sports and recreation","wellness manager","entertainment manager","animation manager"';
  }
  if (/\b(spa therapist|spa therapy|massage therapist|massage therapy|licensed massage therapist|sports massage therapist|masseur|masseuse)\b/.test(query)) {
    return 'spa therapist,massage therapist,masseur,masseuse,wellness therapist';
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

function keywordRelevance(job: any, keyword: string): number {
  const query = normalizeSearchText(keyword);
  if (!query) return 0;
  const title = normalizeSearchText(job.title);
  const tags = normalizeSearchText([
    ...(Array.isArray(job.tags) ? job.tags : [job.tags ?? ""]),
    ...(Array.isArray(job.type) ? job.type : [job.type ?? ""]),
    job.department ?? "", job.team ?? "", job.category ?? "",
  ].join(" "));
  const description = normalizeSearchText(job.description ?? "");
  if (!title && !tags && !description) return 0;

  const aliases = keywordRoleAliases(keyword);
  if (aliases.length) {
    const candidates = aliases.filter(alias =>
      containsSearchPhrase(title, alias) || containsSearchPhrase(tags, alias)
    );
    if (candidates.length) {
      const titleAlias = candidates.find(alias => containsSearchPhrase(title, alias));
      const tagAlias = candidates.find(alias => containsSearchPhrase(tags, alias));
      const matchedAlias = titleAlias ?? tagAlias ?? "";
      const modifiers = query.split(/\s+/).filter(term =>
        term.length > 1 && !matchedAlias.split(" ").includes(term)
      );
      const modifierHits = modifiers.filter(term =>
        containsSearchPhrase(title, term) || containsSearchPhrase(tags, term) || containsSearchPhrase(description, term)
      ).length;
      if (modifiers.length && modifierHits < Math.ceil(modifiers.length * 0.6)) return 0;
      return (titleAlias ? 180 : 115) + Math.min(24, matchedAlias.length) + modifierHits * 7;
    }
  }

  const stopWords = new Set(["a","an","and","at","for","from","in","of","on","or","the","to","with","der","die","das","und","im","mit","de","la","le","el","y","en"]);
  const normalizeToken = (token: string): string => {
    if (token.length > 5 && token.endsWith("ies")) return token.slice(0, -3) + "y";
    if (token.length > 4 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
    return token;
  };
  const terms = [...new Set(query.split(/\s+/).map(normalizeToken).filter(term => term.length > 1 && !stopWords.has(term)))];
  if (!terms.length) return 0;
  const tokens = (field: string) => field.split(/\s+/).filter(Boolean).map(normalizeToken);
  const titleTokens = tokens(title), tagTokens = tokens(tags), bodyTokens = tokens(description);
  const tokenMatches = (term: string, fieldTokens: string[]) =>
    fieldTokens.some(token => token === term || (term.length >= 4 && token.startsWith(term)) || (token.length >= 4 && term.startsWith(token)));
  const titleHits = terms.filter(term => tokenMatches(term, titleTokens)).length;
  const tagHits = terms.filter(term => tokenMatches(term, tagTokens)).length;
  const bodyHits = terms.filter(term => tokenMatches(term, bodyTokens)).length;
  const matched = terms.filter(term => tokenMatches(term, titleTokens) || tokenMatches(term, tagTokens) || tokenMatches(term, bodyTokens)).length;
  const coverage = matched / terms.length;
  if (!titleHits && !tagHits) return 0;
  if (coverage < (terms.length === 1 ? 1 : 0.6)) return 0;
  const exactPhrase = containsSearchPhrase(title, query);
  return 70 + titleHits * 25 + tagHits * 14 + bodyHits * 3 + (exactPhrase ? 40 : 0) + Math.round(coverage * 12);
}

function countryMatch(job: any, country: string): boolean {
  if (!country) return true;
  const requested = normalizeSearchText(country);
  if (["remote", "remote work", "work from anywhere"].includes(requested)) return job.is_remote === true;
  if (["worldwide", "anywhere", "all countries", "global"].includes(requested)) return true;
  // A successful upstream geo query is not sufficient proof of eligibility:
  // some feeds can still return a job whose displayed country is elsewhere.
  // Keep only explicitly unrestricted listings from that feed, or listings
  // whose actual country/location matches the user's selected country.
  const eligibilityLocation = normalizeSearchText(job.location ?? "");
  if (
    job.geo_eligible === true &&
    ["anywhere", "worldwide", "all countries", "global", "work from anywhere"].includes(eligibilityLocation)
  ) return true;

  const target = normalizeCountry(country) || country.trim();
  const targetNormalized = normalizeSearchText(target);
  const actual = job.country
    ? normalizeCountry(String(job.country)) || String(job.country)
    : "";
  if (normalizeSearchText(actual) === targetNormalized) return true;

  const locationParts = String(job.location ?? "")
    .split(/[,;|/]/)
    .map((part: string) => normalizeSearchText(part).replace(/\b(office|hq|headquarters)\b/g, "").trim())
    .filter(Boolean);

  return locationParts.some((part: string) => {
    const explicitCountry = normalizeCountry(part) || part;
    if (normalizeSearchText(explicitCountry) === targetNormalized) return true;

    const knownCityCountry = Object.entries(cityCountries).find(([city]) =>
      normalizeSearchText(city) === part
    )?.[1];
    return normalizeSearchText(knownCityCountry) === targetNormalized;
  });
}

function experienceMatch(job: any, experience: string): boolean {
  if (!experience || experience === "Any Experience") return true;

  const level = String(job.seniority ?? "").toLowerCase();
  const content = `${job.title} ${job.description} ${level}`.toLowerCase();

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

const MAX_CONCURRENT_SOURCE_FETCHES = 4;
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

async function fetchJson(url: string, init: RequestInit = {}): Promise<any> {
  return await withSourceFetchSlot(async () => {
    const response = await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...((init.headers ?? {}) as Record<string, string>),
      },
      signal: init.signal ?? AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error(`Source returned HTTP ${response.status}`);
    }

    return await readJsonWithLimit(response);
  });
}

function normalizeRemoteOK(data: any): any[] {
  const items = Array.isArray(data) ? data : [];
  return items.filter((item: any) => item && item.position && (item.id || item.slug)).map((item: any) => {
    const rawUrl = clean(item.url, 1000);
    const sourceUrl = rawUrl.startsWith("/") ? `https://remoteok.com${rawUrl}` : rawUrl;
    const title = clean(item.position, 250);
    const company = clean(item.company, 200);
    const location = clean(item.location || "Remote", 200);
    const description = stripHtml(item.description, 3500);
    const postedAt = dateOrNull(item.date);
    const postedTimestamp = postedAt ? Date.parse(postedAt) : 0;
    const olderThan60Days = postedTimestamp > 0 && postedTimestamp < Date.now() - 60 * 24 * 60 * 60 * 1000;
    const normalizedTitle = normalizeSearchText(title);
    const normalizedDescription = normalizeSearchText(description);
    const placeholderTitle = new Set(["jobs", "job", "job title", "how apply", "how to apply", "classic", "your job description here"]);
    const placeholderDescription = /sorry no results were found|your job description here|lorem ipsum|interested in pursuing and furthering their careers|please complete the following form if you have/i.test(normalizedDescription);
    const salaryMin = item.salary_min != null && item.salary_min !== "" ? Number(item.salary_min) : null;
    const salaryMax = item.salary_max != null && item.salary_max !== "" ? Number(item.salary_max) : null;
    return {
      id: `remoteok:${clean(item.id ?? item.slug ?? sourceUrl, 180)}`,
      title,
      company,
      location,
      country: inferCountry(location),
      geo_eligible: /worldwide|anywhere|all countries|global/i.test(location),
      salary_min: Number.isFinite(salaryMin) && salaryMin > 0 ? salaryMin : null,
      salary_max: Number.isFinite(salaryMax) && salaryMax > 0 ? salaryMax : null,
      salary_currency: clean(item.salary_currency || "USD", 12),
      type: [],
      tags: arr(item.tags),
      description,
      apply_url: sourceUrl,
      source_url: sourceUrl,
      source: "Remote OK",
      source_class: "curated_remote_board",
      posted_at: postedAt,
      is_remote: true,
      _quality_ok: Boolean(company && title && !olderThan60Days && !placeholderTitle.has(normalizedTitle) && !placeholderDescription),
    };
  }).filter((job: any) => {
    if (!job._quality_ok || !isValidHttpUrl(job.apply_url)) return false;
    try {
      const host = new URL(job.apply_url).hostname.toLowerCase();
      return host === "remoteok.com" || host === "www.remoteok.com";
    } catch {
      return false;
    }
  }).map(({ _quality_ok, ...job }: any) => job);
}

function normalizeHimalayas(data: any, country: string): any[] {
  const items = data?.jobs;
  if (!Array.isArray(items)) return [];
  const countryCode = getJSearchCountryCode(country);
  const hasCountryFilter = Boolean(countryCode);
  const targetCountry = normalizeCountry(country) || country.trim();

  return items.map((item: any) => {
    const rawRestrictions = Array.isArray(item.locationRestrictions) ? item.locationRestrictions : [];
    const restrictions = rawRestrictions.map((value: any) => {
      if (typeof value === "string") return { name: value, code: "" };
      return {
        name: clean(value?.name ?? value?.label ?? value?.value, 100),
        code: clean(value?.alpha2 ?? value?.code, 2).toUpperCase(),
      };
    }).filter((value: any) => value.name || value.code);
    const unrestricted = restrictions.length === 0;
    const normalizedTargetCountry = normalizeSearchText(normalizeCountry(targetCountry) || targetCountry);
    const eligible = !hasCountryFilter || unrestricted || restrictions.some((value: any) => {
      const normalizedRestriction = normalizeSearchText(normalizeCountry(value.name) || value.name);
      return (value.code && value.code === countryCode.toUpperCase()) ||
        (normalizedRestriction && normalizedRestriction === normalizedTargetCountry);
    });
    const expiry = Number(item.expiryDate ?? 0);
    const expiryMs = expiry > 1e12 ? expiry : expiry * 1000;
    if (expiryMs > 0 && expiryMs < Date.now()) return null;
    if (hasCountryFilter && !eligible) return null;

    const title = clean(item.title, 250);
    const company = clean(item.companyName, 200);
    const location = unrestricted
      ? "Worldwide"
      : clean(item.location || restrictions.join(", "), 200) || "Remote";
    const applyUrl = clean(item.applicationLink, 1000);
    const companySlug = clean(item.companySlug, 120);
    const jobSlug = clean(item.slug, 180);
    const guidUrl = clean(item.guid, 1000);
    const sourceUrl = isValidHttpUrl(guidUrl)
      ? guidUrl
      : companySlug && jobSlug
      ? `https://himalayas.app/companies/${encodeURIComponent(companySlug)}/jobs/${encodeURIComponent(jobSlug)}`
      : "https://himalayas.app";
    const published = Number(item.pubDate);
    const publishedMs = published > 0 ? (published > 1e12 ? published : published * 1000) : 0;
    const postedAt = publishedMs > 0 && Number.isFinite(publishedMs)
      ? new Date(publishedMs).toISOString()
      : dateOrNull(item.pubDate);

    return {
      id: `himalayas:${clean(item.guid ?? sourceUrl, 180)}`,
      title,
      company,
      location,
      country: hasCountryFilter && eligible ? targetCountry : inferCountry(location),
      geo_eligible: hasCountryFilter && unrestricted,
      salary_min: item.minSalary != null && Number.isFinite(Number(item.minSalary)) ? Number(item.minSalary) : null,
      salary_max: item.maxSalary != null && Number.isFinite(Number(item.maxSalary)) ? Number(item.maxSalary) : null,
      salary_currency: clean(item.currency, 12),
      salary_period: clean(item.salaryPeriod || "annual", 20),
      type: arr(item.employmentType),
      tags: arr([...(Array.isArray(item.categories) ? item.categories : []), ...(Array.isArray(item.parentCategories) ? item.parentCategories : [])]),
      seniority: clean(item.seniority, 80),
      description: stripHtml(item.description, 3500),
      apply_url: applyUrl,
      source_url: sourceUrl,
      source: "Himalayas",
      source_class: "curated_remote_board",
      posted_at: postedAt,
      is_remote: true,
    };
  }).filter((job: any) => job && job.title && isValidHttpUrl(job.apply_url));
}

function normalizeUSAJobs(data: any): any[] {
  const items = data?.SearchResult?.SearchResultItems;
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => {
    const d = item?.MatchedObjectDescriptor ?? {};
    const remuneration = Array.isArray(d.PositionRemuneration)
      ? d.PositionRemuneration[0] ?? {}
      : d.PositionRemuneration ?? {};
    const min = remuneration.MinimumRange ? Number(remuneration.MinimumRange) : null;
    const max = remuneration.MaximumRange ? Number(remuneration.MaximumRange) : null;
    const interval = clean(remuneration.RateIntervalCode, 40);
    const salary = min && max
      ? `$${min.toLocaleString()} - $${max.toLocaleString()} ${interval}`.trim()
      : min
      ? `$${min.toLocaleString()} ${interval}`.trim()
      : "";
    const location = clean(d.PositionLocationDisplay || d.PositionLocation?.[0]?.LocationName, 200);
    const applyUrl = clean(d.ApplyURI?.[0] ?? d.PositionURI, 1000);
    const title = clean(d.PositionTitle, 250);
    const description = stripHtml(d.UserArea?.Details?.JobSummary ?? d.QualificationSummary, 3500);
    return {
      id: `usajobs:${clean(item?.MatchedObjectId ?? d.PositionID ?? applyUrl, 180)}`,
      title,
      company: clean(d.OrganizationName ?? d.DepartmentName ?? "U.S. Federal Agency", 200),
      location,
      country: inferCountry(location, "USA") ?? "USA",
      salary,
      type: arr(d.PositionSchedule?.[0]?.Name ?? "Full-time"),
      tags: arr([d.JobCategory?.[0]?.Name, d.DepartmentName]),
      description,
      apply_url: applyUrl,
      source: "USAJOBS",
      source_class: "official_government_portal",
      posted_at: dateOrNull(d.PublicationStartDate ?? d.PositionStartDate),
      is_remote: isRemoteJob({ title, location, source: "USAJOBS" }),
    };
  }).filter((job) => job.title && isValidHttpUrl(job.apply_url));
}

function normalizeRemotive(data: any): any[] {
  const items = data?.jobs;
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => {
    const location = clean(item.candidate_required_location || "Remote", 200);
    const title = clean(item.title, 250);
    const applyUrl = clean(item.url, 1000);
    return {
      id: `remotive:${clean(item.id ?? applyUrl, 180)}`,
      title,
      company: clean(item.company_name, 200),
      location,
      country: inferCountry(location),
      salary: clean(item.salary, 120),
      type: arr(item.job_type),
      tags: arr([item.category, ...(Array.isArray(item.tags) ? item.tags : [])]),
      description: stripHtml(item.description, 3500),
      apply_url: applyUrl,
      source: "Remotive",
      source_class: "curated_remote_board",
      posted_at: dateOrNull(item.publication_date),
      is_remote: true,
    };
  }).filter((job) => job.title && isValidHttpUrl(job.apply_url));
}

function normalizeArbeitnow(data: any): any[] {
  const items = data?.data;
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => {
    const location = clean(item.location, 200);
    const title = clean(item.title, 250);
    const applyUrl = clean(item.url, 1000);
    return {
      id: `arbeitnow:${clean(item.slug ?? applyUrl, 180)}`,
      title,
      company: clean(item.company_name, 200),
      location,
      country: inferCountry(location),
      salary: "",
      type: arr(item.job_types),
      tags: arr(item.tags),
      description: stripHtml(item.description, 3500),
      apply_url: applyUrl,
      source: "Arbeitnow",
      source_class: "regional_job_board",
      posted_at: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString() : null,
      is_remote: isRemoteJob({ title, location, remote: item.remote === true }),
    };
  }).filter((job) => job.title && isValidHttpUrl(job.apply_url));
}

function normalizeJobicy(data: any, geoFiltered: boolean): any[] {
  const items = data?.jobs;
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => {
    const location = clean(item.jobGeo || "Remote", 200);
    const title = clean(item.jobTitle, 250);
    const applyUrl = clean(item.url, 1000);
    const min = item.annualSalaryMin ? Number(item.annualSalaryMin) : null;
    const max = item.annualSalaryMax ? Number(item.annualSalaryMax) : null;
    const currency = clean(item.salaryCurrency || "USD", 12);
    const salary = min && max
      ? `${currency} ${min.toLocaleString()} - ${max.toLocaleString()}`
      : min
      ? `${currency} ${min.toLocaleString()}`
      : "";
    return {
      id: `jobicy:${clean(item.id ?? applyUrl, 180)}`,
      title,
      company: clean(item.companyName, 200),
      location,
      country: inferCountry(location),
      geo_eligible: geoFiltered,
      salary,
      type: arr(item.jobType),
      tags: arr([item.jobIndustry, item.jobLevel]),
      seniority: clean(item.jobLevel, 80),
      description: stripHtml(item.jobDescription ?? item.jobExcerpt, 3500),
      apply_url: applyUrl,
      source: "Jobicy",
      source_class: "curated_remote_board",
      posted_at: dateOrNull(item.pubDate),
      is_remote: true,
    };
  }).filter((job) => job.title && isValidHttpUrl(job.apply_url));
}

const jsearchCountryCodes: Record<string, string> = {
  "algeria":"dz","angola":"ao","argentina":"ar","australia":"au","austria":"at","bahrain":"bh",
  "belgium":"be","brazil":"br","canada":"ca","chile":"cl","colombia":"co","czechia":"cz",
  "denmark":"dk","egypt":"eg","finland":"fi","france":"fr","germany":"de","ghana":"gh",
  "greece":"gr","hong kong":"hk","hungary":"hu","india":"in","indonesia":"id","iraq":"iq",
  "ireland":"ie","israel":"il","italy":"it","japan":"jp","jordan":"jo","kenya":"ke",
  "kuwait":"kw","lebanon":"lb","malaysia":"my","mexico":"mx","morocco":"ma","netherlands":"nl",
  "new zealand":"nz","nigeria":"ng","norway":"no","oman":"om","pakistan":"pk","panama":"pa",
  "philippines":"ph","poland":"pl","portugal":"pt","qatar":"qa","romania":"ro","russia":"ru",
  "saudi arabia":"sa","singapore":"sg","somalia":"so","south africa":"za","south korea":"kr",
  "spain":"es","sri lanka":"lk","sweden":"se","switzerland":"ch","taiwan":"tw","thailand":"th",
  "tunisia":"tn","turkey":"tr","uae":"ae","united arab emirates":"ae","uk":"gb",
  "united kingdom":"gb","united states":"us","usa":"us","vietnam":"vn",
};
const jsearchCountryNames: Record<string, string> = Object.fromEntries(
  Object.entries(jsearchCountryCodes).map(([name, code]) => [code, name]),
);

function getJSearchCountryCode(country: string): string {
  const normalized = normalizeSearchText(country);
  if (/^[a-z]{2}$/.test(normalized)) return normalized;
  const canonical = normalizeSearchText(normalizeCountry(country) || country);
  return jsearchCountryCodes[normalized] ?? jsearchCountryCodes[canonical] ?? "";
}

function normalizeJSearch(data: any, selectedCountry: string, selectedCode: string): any[] {
  // OpenWeb Ninja wraps JSearch listings as data.jobs. Keep the legacy
  // array shapes too, so provider response changes do not silently zero results.
  const items = Array.isArray(data?.data?.jobs)
    ? data.data.jobs
    : Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.jobs)
    ? data.jobs
    : [];
  if (!items.length) {
    console.warn("JSearch returned no recognizable job array", {
      topLevelKeys: data && typeof data === "object" ? Object.keys(data) : [],
      dataKeys: data?.data && typeof data.data === "object" && !Array.isArray(data.data)
        ? Object.keys(data.data)
        : [],
    });
    return [];
  }
  return items.map((item: any) => {
    const itemCountryRaw = clean(item.job_country, 100);
    const itemCountry = itemCountryRaw
      ? (getJSearchCountryCode(itemCountryRaw) || normalizeSearchText(itemCountryRaw))
      : "";
    if (itemCountry && itemCountry !== selectedCode) return null;
    const expectedCountry = normalizeCountry(jsearchCountryNames[selectedCode] ?? selectedCountry) || selectedCountry;
    const location = clean(item.job_location || [item.job_city, item.job_state].filter(Boolean).join(", "), 220);
    const inferredJobCountry = inferCountry(location);
    if (!itemCountry && (
      !inferredJobCountry ||
      normalizeSearchText(normalizeCountry(inferredJobCountry) || inferredJobCountry) !== normalizeSearchText(expectedCountry)
    )) return null;
    const countryName = itemCountry ? (jsearchCountryNames[selectedCode] ?? inferredJobCountry ?? selectedCountry) : (inferredJobCountry ?? selectedCountry);
    const title = clean(item.job_title, 250);
    const applyUrl = clean(item.job_apply_link, 1200);
    const min = Number(item.job_min_salary);
    const max = Number(item.job_max_salary);
    const currency = clean(item.job_salary_currency || "", 8);
    const period = clean(item.job_salary_period || "", 20);
    const salary = clean(item.job_salary || (
      Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > 0
        ? `${currency} ${min.toLocaleString()} - ${max.toLocaleString()} ${period}`.trim()
        : ""
    ), 120);
    const highlights = item.job_highlights && typeof item.job_highlights === "object"
      ? Object.values(item.job_highlights).flatMap((value: any) => Array.isArray(value) ? value : [])
      : [];
    const posted = item.job_posted_at_datetime_utc
      ? dateOrNull(item.job_posted_at_datetime_utc)
      : Number(item.job_posted_at_timestamp) > 0
      ? new Date(Number(item.job_posted_at_timestamp) * 1000).toISOString()
      : null;
    return {
      id: `jsearch:${clean(item.job_id ?? applyUrl, 180)}`,
      title,
      company: clean(item.employer_name, 200),
      location: location || countryName,
      country: countryName,
      geo_eligible: true,
      salary,
      type: arr(item.job_employment_types ?? item.job_employment_type),
      tags: arr(highlights),
      description: stripHtml(item.job_description, 3500),
      apply_url: applyUrl,
      source: item.job_publisher
        ? `${clean(item.job_publisher, 100)} · JSearch (OpenWeb Ninja)`
        : "JSearch — OpenWeb Ninja",
      publisher: clean(item.job_publisher, 120),
      source_class: "external_job_aggregator",
      posted_at: posted,
      is_remote: item.job_is_remote === true || isRemoteJob({ title, location, remote: item.job_is_remote === true }),
    };
  }).filter((job: any) => job && job.title && isValidHttpUrl(job.apply_url));
}

async function fetchJSearch(keyword: string, country: string, remoteOnly: boolean): Promise<any[]> {
  const apiKey = Deno.env.get("JSEARCH_API_KEY") ?? "";
  const countryCode = getJSearchCountryCode(country);
  if (!apiKey || !keyword || !countryCode) return [];

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) throw new Error("JSearch cache is not configured");

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const normalizedKeyword = normalizeSearchText(keyword).slice(0, 140);
  const cacheKey = `${countryCode}:${remoteOnly ? "remote" : "all"}:${normalizedKeyword}`;
  const { data: cached, error: cacheReadError } = await admin
    .from("jsearch_search_cache")
    .select("jobs,expires_at")
    .eq("cache_key", cacheKey)
    .maybeSingle();
  if (cacheReadError) console.error("JSearch cache read failed:", cacheReadError.message);

  const cachedJobs = Array.isArray(cached?.jobs) ? cached.jobs : [];
  if (cached?.expires_at && Date.parse(cached.expires_at) > Date.now()) return cachedJobs;

  const { data: quotaData, error: quotaError } = await admin.rpc("reserve_jsearch_request");
  if (quotaError) throw new Error("JSearch monthly quota reservation failed: " + quotaError.message);
  const quota = Array.isArray(quotaData) ? quotaData[0] : quotaData;
  if (!quota?.allowed) {
    console.warn("JSearch monthly evaluation budget reached; serving stale cache if available.");
    return cachedJobs;
  }

  const query = `${keyword} jobs in ${country}`;
  const params = new URLSearchParams({ query, country: countryCode, num_pages: "1" });
  if (remoteOnly) params.set("work_from_home", "true");
  const response = await fetchJson(
    `https://api.openwebninja.com/jsearch/search-v2?${params.toString()}`,
    { headers: { "x-api-key": apiKey } },
  );
  const jobs = normalizeJSearch(response, country, countryCode);
  const fetchedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString();
  const { error: cacheWriteError } = await admin.from("jsearch_search_cache").upsert({
    cache_key: cacheKey,
    country_code: countryCode,
    query_text: query,
    jobs,
    fetched_at: fetchedAt,
    expires_at: expiresAt,
  }, { onConflict: "cache_key" });
  if (cacheWriteError) console.error("JSearch cache write failed:", cacheWriteError.message);
  return jobs;
}

async function fetchUSAJobs(keyword: string): Promise<any[]> {
  const apiKey = Deno.env.get("USAJOBS_API_KEY") ?? "";
  const userAgent = Deno.env.get("USAJOBS_USER_AGENT") ?? "";
  if (!apiKey || !userAgent) return [];
  const params = new URLSearchParams({ ResultsPerPage: "25" });
  if (keyword) params.set("Keyword", keyword);
  const data = await fetchJson(`https://data.usajobs.gov/api/search?${params.toString()}`, {
    headers: {
      "Authorization-Key": apiKey,
      "User-Agent": userAgent,
    },
  });
  return normalizeUSAJobs(data);
}

async function fetchRemotive(keyword: string): Promise<any[]> {
  const params = new URLSearchParams({ limit: "30" });
  if (keyword) params.set("search", keyword);
  const data = await fetchJson(`https://remotive.com/api/remote-jobs?${params.toString()}`);
  return normalizeRemotive(data);
}

async function fetchArbeitnow(): Promise<any[]> {
  const data = await fetchJson("https://www.arbeitnow.com/api/job-board-api");
  return normalizeArbeitnow(data);
}

async function fetchJobicy(keyword: string, country: string): Promise<any[]> {
  const params = new URLSearchParams({ count: "30" });
  if (keyword) params.set("tag", jobicySearchTag(keyword));
  const normalizedCountry = normalizeSearchText(country);
  const useGeo = Boolean(
    normalizedCountry &&
    !["remote", "remote work", "work from anywhere", "worldwide", "anywhere", "all countries", "global"].includes(normalizedCountry),
  );
  if (useGeo) {
    params.set("geo", jobicyGeoSlug(country));
  }
  const data = await fetchJson(`https://jobicy.com/api/v2/remote-jobs?${params.toString()}`);
  return normalizeJobicy(data, useGeo);
}

async function fetchRemoteOK(): Promise<any[]> {
  const data = await fetchJson("https://remoteok.com/api", {
    headers: { "User-Agent": "GlobalCareerAI/1.0 (job search; https://global-career-ai.vercel.app)" },
  });
  return normalizeRemoteOK(data);
}

async function fetchHimalayas(keyword: string, country: string): Promise<any[]> {
  const params = new URLSearchParams({ page: "1" });
  if (keyword) params.set("q", keyword);
  const countryCode = getJSearchCountryCode(country);
  if (countryCode) params.set("country", countryCode.toUpperCase());
  const data = await fetchJson(`https://himalayas.app/jobs/api/search?${params.toString()}`);
  return normalizeHimalayas(data, country);
}

async function fetchStoredJobs(keyword: string, country: string): Promise<any[]> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Stored job search is not configured: missing Supabase service credentials");
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const normalizedCountry = normalizeSearchText(country);
  const remoteOnly = ["remote", "remote work", "work from anywhere"].includes(normalizedCountry);
  const globalSearch = ["", "worldwide", "anywhere", "all countries", "global"].includes(normalizedCountry);
  const countryCandidates = globalSearch || remoteOnly
    ? [null]
    : [...new Set([clean(country, 100), normalizeCountry(country)].filter(Boolean))];

  // Keep three pages for the exact query, then fetch the first page for a
  // small set of known role synonyms. The database full-text filter runs
  // before keywordRelevance, so without these calls valid synonyms never
  // reach the relevance matcher.
  const offsets = [0, 50, 100];
  const roleAliases = keyword ? keywordRoleAliases(keyword) : [];
  const alternateQueries = roleAliases
    .filter((alias) => normalizeSearchText(alias) !== normalizeSearchText(keyword))
    .slice(0, 3);
  const searchRequests = [
    ...offsets.map((offset) => ({ query: keyword, offset })),
    ...alternateQueries.map((query) => ({ query, offset: 0 })),
  ];
  const requests = countryCandidates.flatMap((candidateCountry) =>
    searchRequests.map(({ query, offset }) => admin.rpc("search_jobs_unified", {
      p_query_text: query,
      p_query_embedding: null,
      p_country: candidateCountry,
      p_remote: remoteOnly ? true : null,
      p_employment_type: null,
      p_limit: 50,
      p_offset: offset,
    }))
  );

  const results = await Promise.all(requests);
  const rows: any[] = [];
  for (const result of results) {
    if (result.error) {
      console.error("search_jobs_unified failed:", result.error.message);
      throw new Error("Stored job search failed: " + result.error.message);
    }
    if (Array.isArray(result.data)) rows.push(...result.data);
  }

  const seen = new Set<string>();
  return rows.filter((row: any) => {
    const id = String(row.job_id ?? "");
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  }).map((row: any) => {
    // Keep the database UUID in this mapping scope; the previous filter callback's
    // local variable is not available here and caused "id is not defined".
    const id = String(row.job_id ?? "");
    const title = clean(row.title, 250);
    const company = clean(row.company_name || row.employer, 200);
    const location = clean([row.city, row.country].filter(Boolean).join(", "), 200);
    const applyUrl = clean(row.apply_url, 1000);
    const salaryMin = row.salary_min == null ? null : Number(row.salary_min);
    const salaryMax = row.salary_max == null ? null : Number(row.salary_max);
    const currency = clean(row.salary_currency || row.currency || "", 12);
    const salary = salaryMin != null || salaryMax != null
      ? `${salaryMin ?? "?"}${salaryMax != null ? ` - ${salaryMax}` : ""} ${currency}`.trim()
      : "";
    return {
      id,
      title,
      company,
      location,
      country: clean(row.country, 100) || inferCountry(location, "") || null,
      salary,
      type: arr(row.employment_type),
      tags: arr(row.skills),
      seniority: clean(row.experience_level, 80),
      description: stripHtml(row.description, 3500),
      apply_url: applyUrl,
      source: clean(row.source_name || "Global Career AI", 120),
      source_class: "verified_registry",
      posted_at: dateOrNull(row.created_at),
      is_remote: row.is_remote === true || isRemoteJob({ title, location }),
    };
  }).filter((job) => job.title && isValidHttpUrl(job.apply_url) && (!keyword || keywordRelevance(job, keyword) > 0));
}

function deduplicateJobs(jobs: any[]): any[] {
  const seen = new Set<string>();
  const unique: any[] = [];
  for (const job of jobs) {
    const key = [
      normalizeSearchText(job.title),
      normalizeSearchText(job.company),
      normalizeSearchText(job.country ?? job.location),
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(job);
  }
  return unique;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: buildCorsHeaders(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);

  const origin = req.headers.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return json(req, { error: "origin_not_allowed" }, 403);
  }

  let body: {
    keyword?: unknown;
    query?: unknown;
    country?: unknown;
    experience?: unknown;
    remote_only?: unknown;
    date_range_days?: unknown;
    limit?: unknown;
  } = {};
  try {
    body = await req.json();
  } catch {
    return json(req, { error: "invalid_json" }, 400);
  }

  const keyword = clean(body.keyword ?? body.query ?? "", 140);
  const country = clean(body.country ?? "", 100);
  const experience = clean(body.experience ?? "", 60);
  const remoteOnly = body.remote_only === true || normalizeSearchText(country) === "remote";
  const dateRangeDays = Math.min(Math.max(Number(body.date_range_days) || 28, 1), 365);
  const cutoffTimestamp = Date.now() - dateRangeDays * 86_400_000;
  const limit = Math.min(Math.max(Number(body.limit ?? body.page_size) || 60, 1), 150);

  const tasks: Array<{ name: string; promise: Promise<any[]> }> = [
    { name: "stored", promise: fetchStoredJobs(keyword, country) },
    { name: "remotive", promise: fetchRemotive(keyword) },
    { name: "arbeitnow", promise: fetchArbeitnow() },
    { name: "jobicy", promise: fetchJobicy(keyword, country) },
    { name: "remoteok", promise: fetchRemoteOK() },
    { name: "himalayas", promise: fetchHimalayas(keyword, country) },
  ];

  const normalizedCountry = normalizeSearchText(country);
  const jsearchCode = getJSearchCountryCode(country);
  const globalOrRemoteCountry = !normalizedCountry || ["remote", "remote work", "work from anywhere", "worldwide", "anywhere", "all countries", "global"].includes(normalizedCountry);
  if (!globalOrRemoteCountry && jsearchCode && keyword) {
    tasks.push({ name: "jsearch", promise: fetchJSearch(keyword, country, remoteOnly) });
  }
  if (!normalizedCountry || ["usa", "united states", "united states of america", "us", "worldwide", "anywhere", "global"].includes(normalizedCountry)) {
    tasks.push({ name: "usajobs", promise: fetchUSAJobs(keyword) });
  }

  const settled = await Promise.allSettled(tasks.map((t) => t.promise));
  const rawJobs: any[] = [];
  const sourceStats: Record<string, { ok: boolean; count: number }> = {};

  settled.forEach((result, index) => {
    const sourceName = tasks[index].name;
    if (result.status === "fulfilled") {
      sourceStats[sourceName] = { ok: true, count: result.value.length };
      rawJobs.push(...result.value);
    } else {
      sourceStats[sourceName] = { ok: false, count: 0 };
      console.error(`Source ${sourceName} failed:`, result.reason instanceof Error ? result.reason.message : "fetch_error");
    }
  });

  const deduplicated = deduplicateJobs(rawJobs);
  const afterRemote = deduplicated.filter(job => !remoteOnly || job.is_remote === true);
  const afterCountry = afterRemote.filter(job => countryMatch(job, country));
  const afterExperience = afterCountry.filter(job => experienceMatch(job, experience));
  const afterDate = afterExperience.filter(job => {
    const postedAt = job.posted_at ?? job.created_at ?? null;
    if (!postedAt) return true;
    const timestamp = Date.parse(String(postedAt));
    return !Number.isFinite(timestamp) || timestamp >= cutoffTimestamp;
  });
  const ranked = afterDate.map(job => ({ ...job, _score: keyword ? keywordRelevance(job, keyword) : 1 }));
  const afterRelevance = ranked.filter(job => !keyword || job._score > 0);
  const filtered = afterRelevance
    .sort((a, b) => {
      if (b._score !== a._score) return b._score - a._score;
      const timeA = a.posted_at ? Date.parse(a.posted_at) : 0;
      const timeB = b.posted_at ? Date.parse(b.posted_at) : 0;
      return timeB - timeA;
    })
    .slice(0, limit)
    .map(({ _score, ...job }) => ({ ...job, relevance_score: _score }));

  return json(req, {
    success: true,
    access: "public_search",
    jobs: filtered,
    total: filtered.length,
    stages: {
      fetched: rawJobs.length,
      deduplicated: deduplicated.length,
      after_remote: afterRemote.length,
      after_country: afterCountry.length,
      after_experience: afterExperience.length,
      after_date: afterDate.length,
      after_relevance: afterRelevance.length,
      returned: filtered.length,
    },
    sources: sourceStats,
  });
});