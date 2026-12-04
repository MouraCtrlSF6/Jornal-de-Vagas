import { Insi } from './insi.js';
import { CWI } from './cwi.js';
import { SKA } from './ska.js';
import { Altus } from './altus.js';
import { SAP } from './sap.js';
import { CIAndT } from './ciandt.js';
import { Telus } from './telus.js';
import { V4 } from './v4.js';
import { GVdasa } from './gvdasa.js';
import { Sicredi } from './sicredi.js';
import { IFood } from './ifood.js';
import { GitLab } from './gitlab.js';
import { GitHub } from './github.js';
import { Meta } from './meta.js';
import { Nvidia } from './nvidia.js';
import { Amazon } from './amazon.js';
import { Google } from './google.js';
import { Microsoft } from './microsoft.js';
import { Atlassian } from './atlassian.js';
import { Bird } from './bird.js';
import { Turing } from './turing.js';
import { XTeam } from './xteam.js';
import { BairesDev } from './bairesdev.js';
import { Encora } from './encora.js';
import { Howdy } from './howdy.js';
import { Arc } from './arc.js';
import { Revelo } from './revelo.js';
import { Tecla } from './tecla.js';
import { Booking } from './booking.js';
import { Spotify } from './spotify.js';
import { Supercell } from './supercell.js';
import { Trivago } from './trivago.js';
import { Miro } from './miro.js';
import { Revolut } from './revolut.js';
import { Capgemini } from './capgemini.js';
import { Accenture } from './accenture.js';
import { AtosEviden } from './atos-eviden.js';
import { Nortal } from './nortal.js';
import { PrimeIT } from './primeit.js';

export const registry = new Map([
  ['insi', Insi],
  ['cwi', CWI],
  ['ska', SKA],
  ['altus', Altus],
  ['sap', SAP],
  ['ciandt', CIAndT],
  ['telus', Telus],
  ['v4', V4],
  ['gvdasa', GVdasa],
  ['sicredi', Sicredi],
  ['ifood', IFood],
  ['gitlab', GitLab],
  ['github', GitHub],
  ['meta', Meta],
  ['nvidia', Nvidia],
  ['amazon', Amazon],
  ['google', Google],
  ['microsoft', Microsoft],
  ['atlassian', Atlassian],
  ['bird', Bird],
  ['turing', Turing],
  ['xteam', XTeam],
  ['bairesdev', BairesDev],
  ['encora', Encora],
  ['howdy', Howdy],
  ['arc', Arc],
  ['revelo', Revelo],
  ['tecla', Tecla],
  ['booking', Booking],
  ['spotify', Spotify],
  ['supercell', Supercell],
  ['trivago', Trivago],
  ['miro', Miro],
  ['revolut', Revolut],
  ['capgemini', Capgemini],
  ['accenture', Accenture],
  ['atos-eviden', AtosEviden],
  ['nortal', Nortal],
  ['primeit', PrimeIT],
]);

export function validateRegistry(companies) {
  const ids = companies.map(company => company.id);
  const missing = ids.filter(id => !registry.has(id));
  const extra = [...registry.keys()].filter(id => !ids.includes(id));
  if (new Set(ids).size !== ids.length || missing.length || extra.length) {
    throw new Error(`Registro de empresas inválido: ausentes=${missing}; extras=${extra}`);
  }
}
