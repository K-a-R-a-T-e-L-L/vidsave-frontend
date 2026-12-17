import { notFound } from 'next/navigation';
import KitPage from '@/app/components/Kits/KitPage';
import { details } from '@/app/components/Kits/details';
import { kitBySlug, kitPath, kitImage, kitPrice } from '@/app/lib/kits';
import { siteMetadata } from '@/app/lib/cms';

type Props = { params: Promise<{ slug: string }> };
async function getKit({ params }: Props) {
  const kit = kitBySlug((await params).slug);
  if (!kit) notFound();
  return kit;
}
export async function generateMetadata(props: Props) {
  const kit = await getKit(props);
  return siteMetadata(
    details[kit.slug].title + ' «' + kit.name + '» в Кузбассе',
    '«' +
      kit.name +
      '» — ' +
      kit.cameras +
      ' (' +
      kit.resolution +
      '), ' +
      kit.storage[0].toLowerCase() +
      kit.storage.slice(1) +
      '. Архив примерно на ' +
      kit.archive +
      '. Около ' +
      kitPrice(kit) +
      ' с установкой в Кемерово и Кузбассе.',
    kitPath(kit),
    { url: kitImage(kit), alt: kit.name },
  );
}
export default async function Page(props: Props) {
  return <KitPage kit={await getKit(props)} />;
}
