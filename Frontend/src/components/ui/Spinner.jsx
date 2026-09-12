export default function Spinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'h-5 w-5', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return <div className={`flex justify-center items-center ${className}`}><div className={`animate-spin rounded-full border-2 border-brand-200 dark:border-brand-900 border-t-brand-600 dark:border-t-brand-400 ${sizes[size]}`} /></div>;
}
