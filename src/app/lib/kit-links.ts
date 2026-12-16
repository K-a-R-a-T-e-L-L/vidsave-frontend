import type { Kit } from './kits';
import { kits } from './kits';

const choice = 'kak-vybrat-videonablyudenie-dlya-doma-v-kuzbasse';
const cloud = 'oblako-ili-videoregistrator-za-tri-goda';
const local = 'videonablyudenie-bez-abonentskoy-platy';
const winter = 'ulichnye-kamery-zimoy-v-sibiri';
const home = 'gde-postavit-kamery-v-chastnom-dome';
const cost = 'stoimost-videonablyudeniya-na-2-i-4-kamery';
const mobile = 'videonablyudenie-na-dache-bez-interneta';
const archive = 'raschet-arhiva-videonablyudeniya';
const poe = 'poe-kommutator-dlya-ip-kamer';
const cameras = 'kamery-na-fasadah-i-u-vhoda';
const rack = 'telekommunikacionnye-shkafy';
const ip = 'ustanovka-ip-kamer';
const cable = 'prokladka-kabelya-utp-cat-5e';
const router = 'ustanovka-4g-wi-fi-routera';
const recorder = 'ustanovka-nvr-(ip)-videoregistratora';
const power = 'podklyuchenie-setevogo-poe-kommutatora';

type Links = { blog: string[]; projects: string[]; services: string[] };
const links: Record<Kit['slug'] | 'catalog', Links> = {
  catalog: {
    blog: [choice, cost, mobile, home, archive],
    projects: [cameras, rack],
    services: [ip, router, power, recorder],
  },
  '4g-lite': { blog: [mobile, local, home], projects: [cameras], services: [ip] },
  byudzhetnyj: { blog: [cost, mobile, local], projects: [cameras], services: [ip, router] },
  'dostupnaya-bezopasnost': { blog: [poe, home, winter], projects: [cameras], services: [ip, power, cable] },
  'gotovoe-reshenie': {
    blog: [cloud, archive, 'priemka-videonablyudeniya'],
    projects: [rack],
    services: [recorder, power, router],
  },
  'maksimum-detalej': {
    blog: [cost, archive, poe, winter],
    projects: [cameras, rack],
    services: [ip, cable, recorder, power],
  },
};

export type KitSource = keyof Links;
export function kitResources<T extends { slug: string }>(kind: KitSource, items: T[], kit?: Kit) {
  const slugs = links[kit?.slug ?? 'catalog'][kind];
  return slugs.flatMap((slug) => items.filter((item) => item.slug === slug));
}
export function matchingKits(kind: KitSource, slug: string) {
  return kits.filter((kit) => links[kit.slug][kind].includes(slug));
}
