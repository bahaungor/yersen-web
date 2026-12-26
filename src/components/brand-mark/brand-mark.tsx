// Same drawing as public/favicon.svg; colors follow the theme here.
export default function BrandMark({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28' fill='none' strokeWidth='1.95' strokeLinecap='round' strokeLinejoin='round'>
      <rect fill='light-dark(#005555, #fff6e9)' width='28' height='28' rx='7' />
      <path stroke='light-dark(#ffffff, #005555)' d='M4.79 14.55H12.01A3.61 3.61 0 1 0 10.72 17.31M15.77 14.55H22.99A3.61 3.61 0 1 0 21.7 17.31M10.57 23.35H14.47Q17.5 23.35 18.51 21.4' />
      <path stroke='light-dark(#ff7a55, #f0492e)' d='M5.51 8.05H11.29M16.35 7.47Q19.52 3.72 22.7 5.16' />
    </svg>
  );
}