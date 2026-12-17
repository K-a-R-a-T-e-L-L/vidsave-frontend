import KitPage from '@/app/components/Kits/KitPage';
import { kits, kitsPath, kitPrice, kitImage } from '@/app/lib/kits';
import { siteMetadata } from '@/app/lib/cms';

export const generateMetadata = () =>
  siteMetadata(
    'Комплекты видеонаблюдения с установкой в Кемерово и Кузбассе',
    'Пять комплектов видеонаблюдения с монтажом в Кемерово и Кузбассе. Одна 4G-камера — около ' +
      kitPrice(kits[0]) +
      '. Сравните цены, зоны обзора и сроки хранения видео.',
    kitsPath,
    { url: kitImage(kits[4]), alt: kits[4].name },
  );
export default function Page() {
  return <KitPage />;
}
