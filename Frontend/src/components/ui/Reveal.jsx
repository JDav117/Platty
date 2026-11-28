// La única entrada de una página: los hijos suben 12px y aparecen en orden,
// 45 ms entre uno y otro, una sola vez. El contenido es visible por defecto
// (la animación parte de un estado ya pintado) y se apaga con "reducir
// movimiento". Reemplaza a FadeIn y Stagger, que ocultaban el contenido hasta
// que un IntersectionObserver lo revelaba.
export default function Reveal({ as: Comp = 'div', index = 0, className = '', children, ...props }) {
  return (
    <Comp className={`reveal ${className}`} style={{ '--i': index }} {...props}>
      {children}
    </Comp>
  );
}
