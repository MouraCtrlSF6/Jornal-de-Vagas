import { Accenture } from "./accenture.js";
import { Altus } from "./altus.js";
import { Amazon } from "./amazon.js";
import { Arc } from "./arc.js";
import { Atlassian } from "./atlassian.js";
import { AtosEviden } from "./atos-eviden.js";
import { BairesDev } from "./bairesdev.js";
import { Bird } from "./bird.js";
import { Booking } from "./booking.js";
import { Capgemini } from "./capgemini.js";
import { CIAndT } from "./ciandt.js";
import { CWI } from "./cwi.js";
import { Encora } from "./encora.js";
import { GitHub } from "./github.js";
import { GitLab } from "./gitlab.js";
import { Google } from "./google.js";
import { GVdasa } from "./gvdasa.js";
import { Howdy } from "./howdy.js";
import { IFood } from "./ifood.js";
import { Insi } from "./insi.js";
import { Meta } from "./meta.js";
import { Microsoft } from "./microsoft.js";
import { Miro } from "./miro.js";
import { Nortal } from "./nortal.js";
import { Nvidia } from "./nvidia.js";
import { PrimeIT } from "./primeit.js";
import { Revelo } from "./revelo.js";
import { Revolut } from "./revolut.js";
import { SAP } from "./sap.js";
import { Sicredi } from "./sicredi.js";
import { SKA } from "./ska.js";
import { Spotify } from "./spotify.js";
import { Supercell } from "./supercell.js";
import { Tecla } from "./tecla.js";
import { Telus } from "./telus.js";
import { Trivago } from "./trivago.js";
import { Turing } from "./turing.js";
import { V4 } from "./v4.js";
import { XTeam } from "./xteam.js";

export const registry = new Map([
  ["insi", Insi],
  ["cwi", CWI],
  ["ska", SKA],
  ["altus", Altus],
  ["sap", SAP],
  ["ciandt", CIAndT],
  ["telus", Telus],
  ["v4", V4],
  ["gvdasa", GVdasa],
  ["sicredi", Sicredi],
  ["ifood", IFood],
  ["gitlab", GitLab],
  ["github", GitHub],
  ["meta", Meta],
  ["nvidia", Nvidia],
  ["amazon", Amazon],
  ["google", Google],
  ["microsoft", Microsoft],
  ["atlassian", Atlassian],
  ["bird", Bird],
  ["turing", Turing],
  ["xteam", XTeam],
  ["bairesdev", BairesDev],
  ["encora", Encora],
  ["howdy", Howdy],
  ["arc", Arc],
  ["revelo", Revelo],
  ["tecla", Tecla],
  ["booking", Booking],
  ["spotify", Spotify],
  ["supercell", Supercell],
  ["trivago", Trivago],
  ["miro", Miro],
  ["revolut", Revolut],
  ["capgemini", Capgemini],
  ["accenture", Accenture],
  ["atos-eviden", AtosEviden],
  ["nortal", Nortal],
  ["primeit", PrimeIT]
]);

export function validateRegistry(companies) {
  const ids = companies.map((company) => company.id);

  const missing = ids.filter((id) => !registry.has(id));

  const extra = [...registry.keys()].filter((id) => !ids.includes(id));

  if (new Set(ids).size !== ids.length || missing.length || extra.length) {
    throw new Error(
      `Registro de empresas inválido:\n\tausentes=${missing}\n\textras=${extra}`
    );
  }
}
