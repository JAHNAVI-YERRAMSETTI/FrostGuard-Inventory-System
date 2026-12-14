import { Box, Avatar } from '@mui/material';
import { fileUrl } from '../services/api';

/** Generic fallback category illustrations (no brand packaging). */
const ART = {
  icecream: { bg: '#fde8ef', svg: (<g><path d="M22 30 L32 54 L42 30 Z" fill="#e0a96d" /><path d="M25 33 L39 33 M27 39 L37 39 M29 45 L35 45" stroke="#b9824a" strokeWidth="1.5" /><circle cx="27" cy="24" r="8" fill="#f48fb1" /><circle cx="37" cy="24" r="8" fill="#fff3e0" /><circle cx="32" cy="17" r="8" fill="#a1887f" /></g>) },
  paneer: { bg: '#fff8e1', svg: (<g><path d="M14 28 L32 18 L50 28 L50 44 L32 54 L14 44 Z" fill="#fff3c4" stroke="#e6c35c" strokeWidth="2" /><path d="M14 28 L32 38 L50 28 M32 38 L32 54" stroke="#e6c35c" strokeWidth="2" fill="none" /><circle cx="38" cy="44" r="2.5" fill="#f2d16b" /><circle cx="24" cy="42" r="2" fill="#f2d16b" /></g>) },
  curd: { bg: '#e3f2fd', svg: (<g><path d="M18 24 H46 L42 52 H22 Z" fill="#fff" stroke="#90caf9" strokeWidth="2" /><rect x="16" y="19" width="32" height="6" rx="2" fill="#64b5f6" /><path d="M21 34 H43" stroke="#bbdefb" strokeWidth="2" /></g>) },
  plant: { bg: '#e8f5e9', svg: (<g><path d="M32 52 C32 40 30 30 20 22 C34 20 42 30 32 52 Z" fill="#66bb6a" /><path d="M32 52 C33 38 38 30 48 26 C48 40 40 48 32 52 Z" fill="#43a047" /><circle cx="24" cy="46" r="4" fill="#c5a572" /><circle cx="40" cy="47" r="3.5" fill="#c5a572" /></g>) },
  veg: { bg: '#fff3e0', svg: (<g><rect x="14" y="26" width="16" height="12" rx="6" fill="#f0a64b" /><rect x="33" y="22" width="17" height="12" rx="6" fill="#e8913a" /><rect x="22" y="40" width="18" height="12" rx="6" fill="#f3b562" /><circle cx="20" cy="31" r="1.2" fill="#c97a2b" /><circle cx="41" cy="27" r="1.2" fill="#c97a2b" /><circle cx="31" cy="46" r="1.2" fill="#c97a2b" /></g>) },
  meatalt: { bg: '#fbe9e7', svg: (<g><ellipse cx="28" cy="32" rx="14" ry="11" fill="#c97b5b" /><rect x="38" y="36" width="14" height="5" rx="2.5" transform="rotate(30 38 36)" fill="#efe6dc" /><circle cx="50" cy="45" r="4" fill="#efe6dc" /><circle cx="23" cy="29" r="2" fill="#a85f42" /><circle cx="31" cy="35" r="1.6" fill="#a85f42" /><path d="M14 54 C22 48 30 50 34 54" stroke="#8bc34a" strokeWidth="3" fill="none" /></g>) },
  seafoodalt: { bg: '#e0f7fa', svg: (<g><path d="M14 32 C22 20 38 20 46 32 C38 44 22 44 14 32 Z" fill="#4fc3f7" /><path d="M46 32 L54 24 L54 40 Z" fill="#29b6f6" /><circle cx="22" cy="30" r="2" fill="#0d2149" /><path d="M28 26 C31 30 31 34 28 38 M34 26 C37 30 37 34 34 38" stroke="#81d4fa" strokeWidth="2" fill="none" /></g>) },
  snacks: { bg: '#fff8e1', svg: (<g><path d="M14 30 C14 20 50 20 50 30 Z" fill="#f2b75b" /><circle cx="24" cy="25" r="1" fill="#fff" /><circle cx="32" cy="23" r="1" fill="#fff" /><circle cx="40" cy="25" r="1" fill="#fff" /><rect x="13" y="31" width="38" height="4" rx="2" fill="#7cb342" /><rect x="14" y="35" width="36" height="6" rx="3" fill="#8d5a3b" /><rect x="13" y="41" width="38" height="3" rx="1.5" fill="#fdd835" /><path d="M14 45 H50 C50 51 14 51 14 45 Z" fill="#f2b75b" /></g>) },
  other: { bg: '#eceff1', svg: (<g><path d="M14 24 L32 16 L50 24 L50 46 L32 54 L14 46 Z" fill="#d7b98e" /><path d="M14 24 L32 32 L50 24 M32 32 V54" stroke="#b08d5e" strokeWidth="2" fill="none" /><path d="M23 20 L41 28 V34" stroke="#b08d5e" strokeWidth="2" fill="none" /><path d="M20 38 L26 40.5 M20 42 L26 44.5" stroke="#fff" strokeWidth="2" /></g>) },
};

export function CategoryArt({ imageKey = 'other', size = 64, rounded = 12 }) {
  const a = ART[imageKey] || ART.other;
  return (
    <Box sx={{ width: size, height: size, borderRadius: `${rounded}px`, bgcolor: a.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width={size * 0.86} height={size * 0.86} viewBox="0 0 64 64">{a.svg}</svg>
    </Box>
  );
}

/** product image if uploaded, otherwise the category fallback illustration */
export default function ProductImage({ imageUrl, imageKey, size = 44 }) {
  if (imageUrl) return <Avatar variant="rounded" src={fileUrl(imageUrl)} sx={{ width: size, height: size, borderRadius: 2 }} />;
  return <CategoryArt imageKey={imageKey} size={size} rounded={8} />;
}
