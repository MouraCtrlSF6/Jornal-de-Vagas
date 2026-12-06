export const SEARCH_TERMS = [
  "Developer",
  "Desenvolvedor",
  "Software",
  "Engenheiro de Software",
  "Frontend",
  "Front-end",
  "Front end",
  "Backend",
  "Back-end",
  "Back end",
  "Fullstack",
  "Full-stack",
  "Full stack"
];

const ROLES = ["frontend", "backend", "fullstack"];

const LEVELS = ["pleno", "senior"];

const HYBRID_CITIES = [
  "Alvorada",
  "Araricá",
  "Arroio dos Ratos",
  "Cachoeirinha",
  "Campo Bom",
  "Canoas",
  "Capela de Santana",
  "Charqueadas",
  "Dois Irmãos",
  "Eldorado do Sul",
  "Estância Velha",
  "Esteio",
  "Glorinha",
  "Gravataí",
  "Guaíba",
  "Igrejinha",
  "Ivoti",
  "Montenegro",
  "Nova Hartz",
  "Nova Santa Rita",
  "Novo Hamburgo",
  "Parobé",
  "Portão",
  "Porto Alegre",
  "Rolante",
  "Santo Antônio da Patrulha",
  "São Jerônimo",
  "São Leopoldo",
  "São Sebastião do Caí",
  "Sapiranga",
  "Sapucaia do Sul",
  "Taquara",
  "Triunfo",
  "Viamão"
];

export const CRITERIA = Object.freeze({
  roles: ROLES,
  levels: LEVELS,
  publishedWithinDays: 14,
  timezone: "America/Sao_Paulo",
  remoteCountry: "Brazil",
  hybridCities: HYBRID_CITIES
});

export const normalize = (value = "") =>
  String(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Eligibility is assessed from the PDFs by the agent, never from listing metadata.
export function matchesListing(job, terms = SEARCH_TERMS) {
  const title = normalize(job.title);
  return terms.some((term) => title.includes(normalize(term)));
}
