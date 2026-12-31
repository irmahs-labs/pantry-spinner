/**
 * The app's own icon, a folder with a steaming pot: the same picture as its icon on
 * irmahs.dev's desktop (IrmaOS), and the favicon.
 */
export const PantryIcon = ({ size = 40 }: { size?: number }) => (
  <img src="/favicon.png" alt="" width={size} height={size} />
);
