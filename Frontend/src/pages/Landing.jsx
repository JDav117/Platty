import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { recipesAPI } from '../api';
import Button from '../components/ui/Button';
import FadeIn from '../components/ui/FadeIn';
import Stagger from '../components/ui/Stagger';
import { HiSparkles, HiBookOpen, HiHeart, HiShare, HiChartBar, HiArrowRight, HiStar } from 'react-icons/hi';

const features = [
  { icon: HiBookOpen, title: 'Publica tus recetas', desc: 'Comparte tus creaciones con fotos, videos e instrucciones paso a paso.' },
  { icon: HiHeart, title: 'Guarda favoritas', desc: 'Crea tu colección personal y nunca pierdas una receta que te encantó.' },
  { icon: HiShare, title: 'Interactúa', desc: 'Comenta, califica y descubre nuevas recetas de toda la comunidad.' },
  { icon: HiChartBar, title: 'Inspírate', desc: 'Explora por categorías, tendencias y las mejor calificadas.' },
];

export default function Landing() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [recientes, setRecientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const destino = (slug) => (user ? '/recipes/' + slug : '/register');

  // Reemplaza a las métricas inventadas: recetas reales, se actualiza solo y no
  // afirma una escala que la comunidad todavía no tiene.
  useEffect(() => {
    recipesAPI.getAll({ limit: 3 })
      .then(({ data }) => setRecientes(data.data || []))
      .catch(() => setRecientes([]))
      .finally(() => setCargando(false));
  }, []);

  return (
    <div className="min-h-screen">
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="hero-surface" />
        <div className="hero-glow-warm" />
        <div className="hero-glow-cool" />

        <div className="max-w-7xl mx-auto px-4 py-24 md:py-32 relative z-10">
          <div className="flex flex-col md:flex-row items-center gap-12">
            {/* 1. Nombre y mensaje · 2. Acción */}
            <FadeIn className="flex-1 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-600/10 dark:bg-white/10 border border-brand-600/20 dark:border-white/20 text-brand-700 dark:text-cream/80 text-sm mb-6">
                <HiSparkles className="w-4 h-4" /> Red social de cocina
              </div>
              <h1 className="text-6xl md:text-8xl font-extrabold tracking-tight text-ink dark:text-cream mb-5">Platty</h1>
              <p className="text-2xl md:text-3xl font-medium text-ink/90 dark:text-cream/90 mb-3">Cocina, postea y saborea.</p>
              <p className="text-base md:text-lg text-ink/65 dark:text-cream/70 mb-10 max-w-xl mx-auto md:mx-0 leading-relaxed">
                La red social donde compartes tu pasión por la cocina. Publica recetas, descubre nuevas ideas y conecta con foodies como tú.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
                {user ? (
                  <Button size="lg" variant="cta" className="shadow-xl hover:shadow-2xl hover:scale-105 transition-all" onClick={() => navigate('/explorar')}>
                    Explorar recetas <HiArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                ) : (
                  <Link to="/register"><Button size="lg" variant="cta" className="shadow-xl hover:shadow-2xl hover:scale-105 transition-all">Comenzar ahora <HiArrowRight className="ml-2 w-4 h-4" /></Button></Link>
                )}
              </div>
            </FadeIn>

            {/* 3. El símbolo, pieza de apoyo. Va una sola vez en el viewport. */}
            <FadeIn delay={0.2} className="flex-1 hidden md:flex justify-center">
              <div className="relative w-80 h-80 grid place-items-center">
                <div className="hero-halo" />
                {/* Interino: el filtro simula el mark plano hasta tener los SVG en
                    petróleo y blanco exportados del vector original. */}
                <img
                  src="/Platty-Logo.png"
                  alt="Platty"
                  className="hero-symbol w-72 h-72 object-contain relative z-10 opacity-90 [filter:brightness(0)] dark:[filter:brightness(0)_invert(1)]"
                  style={{ animation: 'float 6s ease-in-out infinite' }}
                />
              </div>
            </FadeIn>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-cream dark:from-ink-900 to-transparent" />
      </section>

      {/* ---------- 4. Contenido real: lo último de la comunidad ---------- */}
      <section className="relative -mt-12 z-20 max-w-5xl mx-auto px-4">
        <FadeIn>
          <div className="glass-strong rounded-2xl p-6 md:p-8">
            <div className="flex items-baseline justify-between gap-4 mb-5">
              <h2 className="text-lg font-bold">Lo último de la comunidad</h2>
              <Link to={user ? "/explorar" : "/register"} className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline whitespace-nowrap">Ver todas →</Link>
            </div>

            {cargando ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[4/3] rounded-xl bg-cream-200 dark:bg-ink-600 mb-3" />
                    <div className="h-4 w-3/4 rounded bg-cream-200 dark:bg-ink-600" />
                  </div>
                ))}
              </div>
            ) : recientes.length === 0 ? (
              <p className="text-sm text-ink/60 dark:text-cream/60">
                Todavía no hay recetas publicadas. <Link to="/crear-receta" className="text-brand-600 dark:text-brand-400 hover:underline">Publica la primera</Link>.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {recientes.map((r) => (
                  <Link key={r.id} to={destino(r.slug)} className="group block">
                    <div className="aspect-[4/3] rounded-xl overflow-hidden bg-cream-200 dark:bg-ink-600 mb-3">
                      {r.imagenes && r.imagenes[0] && r.imagenes[0].url
                        ? <img src={r.imagenes[0].url} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        : <div className="w-full h-full grid place-items-center text-ink/30 dark:text-cream/30"><HiBookOpen className="w-8 h-8" /></div>}
                    </div>
                    <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">{r.titulo}</h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-ink/55 dark:text-cream/55">
                      <span className="line-clamp-1">{r.creador_nombre}</span>
                      {Number(r.total_ratings) > 0 && (
                        <span className="inline-flex items-center gap-0.5 accent-figure font-semibold">
                          <HiStar className="w-3.5 h-3.5" />{Number(r.avg_rating).toFixed(1)}
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </FadeIn>
      </section>

      {/* ---------- Funcionalidades ---------- */}
      <section className="max-w-7xl mx-auto px-4 py-24">
        <FadeIn>
          <div className="text-center mb-16">
            <span className="text-sm font-semibold text-brand-600 dark:text-brand-400 uppercase tracking-widest">Funcionalidades</span>
            <h2 className="text-4xl md:text-5xl font-bold mt-3 mb-4">Todo lo que necesitas</h2>
            <p className="text-ink/60 dark:text-cream/60 max-w-xl mx-auto text-lg">Una plataforma completa para compartir tu pasión por la cocina.</p>
          </div>
        </FadeIn>
        <Stagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" staggerDelay={0.1}>
          {features.map((f) => (
            <div key={f.title} className="card-hover p-8 text-center group">
              <div className="w-14 h-14 bg-brand-50 dark:bg-brand-900/40 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform duration-300">
                <f.icon className="w-7 h-7 text-brand-600 dark:text-brand-400" />
              </div>
              <h3 className="font-semibold text-lg mb-3">{f.title}</h3>
              <p className="text-sm text-ink/60 dark:text-cream/60 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </Stagger>
      </section>

      {/* ---------- CTA ---------- */}
      {!user && (
        <section className="relative overflow-hidden">
          <div className="hero-surface" />
          <div className="hero-glow-warm" />
          <div className="relative z-10 max-w-4xl mx-auto px-4 py-20 text-center">
            <FadeIn>
              <h2 className="text-4xl md:text-5xl font-bold text-ink dark:text-cream mb-4">¿Listo para compartir tu sazón?</h2>
              <p className="text-ink/65 dark:text-cream/70 mb-10 text-xl">Únete a Platty y forma parte de la comunidad culinaria más sabrosa.</p>
              <Link to="/register"><Button size="lg" variant="cta" className="shadow-xl hover:shadow-2xl hover:scale-105 transition-all">Crear cuenta gratis <HiArrowRight className="ml-2 w-4 h-4" /></Button></Link>
            </FadeIn>
          </div>
        </section>
      )}

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-cream-300 dark:border-ink-600 bg-white/40 dark:bg-ink-800/40 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <img src="/Platty-Logo.png" alt="" className="h-8 w-8 opacity-80 [filter:brightness(0)] dark:[filter:brightness(0)_invert(1)]" />
              <span className="font-bold text-lg wordmark">Platty</span>
            </div>
            <p className="text-sm text-ink/55 dark:text-cream/55">Cocina, postea y saborea. &copy; {new Date().getFullYear()}</p>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-symbol { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
