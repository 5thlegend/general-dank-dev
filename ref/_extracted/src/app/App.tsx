import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight, Plus, X, MessageSquare, Send, Sparkles,
  Play, Package, ChevronRight, Minus, ExternalLink,
} from "lucide-react";

// ── Data ──────────────────────────────────────────────────────────────────────

const PRODUCTS = [
  {
    id: 1,
    name: "Cinematic Brand System",
    category: "Identity",
    price: 18000,
    tag: "Flagship",
    description:
      "Complete visual identity engineered for motion and stillness. Logo architecture, motion grammar, spatial systems, and a full asset library.",
    deliverables: ["Logo Suite", "Motion Identity", "Brand Guidelines", "Asset Library"],
    demoImage:
      "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=500&fit=crop&auto=format",
    accentColor: "#C9A84C",
  },
  {
    id: 2,
    name: "Digital Experience Design",
    category: "Product",
    price: 24000,
    tag: "Popular",
    description:
      "Full-stack UX/UI for web and native platforms. Research, IA, interaction design, design system, and developer handoff.",
    deliverables: ["UX Research", "Design System", "Prototypes", "Dev Handoff"],
    demoImage:
      "https://images.unsplash.com/photo-1551721434-8b94ddff0e6d?w=800&h=500&fit=crop&auto=format",
    accentColor: "#A8FF3E",
  },
  {
    id: 3,
    name: "Motion & Film Production",
    category: "Film",
    price: 32000,
    tag: "Premium",
    description:
      "Director-led commercial production. Concepting, storyboarding, 3-day shoot, VFX, color grade, and multi-format delivery.",
    deliverables: ["Concept & Script", "3-Day Shoot", "VFX Package", "All Formats"],
    demoImage:
      "https://images.unsplash.com/photo-1536240478700-b869ad10e2c6?w=800&h=500&fit=crop&auto=format",
    accentColor: "#FF6B35",
  },
  {
    id: 4,
    name: "AI-Native Web Platform",
    category: "Technology",
    price: 28000,
    tag: "New",
    description:
      "Custom web platform engineered with AI-native architecture. LLM integration, semantic search, personalization, and analytics.",
    deliverables: ["Platform Build", "AI Integration", "CMS", "3-Month Support"],
    demoImage:
      "https://images.unsplash.com/photo-1677442135703-1787eea5ce01?w=800&h=500&fit=crop&auto=format",
    accentColor: "#B794F4",
  },
  {
    id: 5,
    name: "Campaign Strategy & Launch",
    category: "Strategy",
    price: 22000,
    tag: "Full-Funnel",
    description:
      "End-to-end campaign architecture from positioning through activation. Multi-channel, data-driven, and measurable from day one.",
    deliverables: ["Strategy Deck", "Media Plan", "Creative Direction", "Launch Ops"],
    demoImage:
      "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&h=500&fit=crop&auto=format",
    accentColor: "#F6C90E",
  },
];

const SHOWCASE = [
  {
    id: 1,
    client: "Veyron Motors",
    project: "Launch Identity & Campaign",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=900&h=700&fit=crop&auto=format",
    tags: ["Brand", "Film", "Campaign"],
  },
  {
    id: 2,
    client: "Axiom Capital",
    project: "Digital Platform Redesign",
    year: "2024",
    image:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=700&h=420&fit=crop&auto=format",
    tags: ["Product", "Technology"],
  },
  {
    id: 3,
    client: "Nocturne Fragrance",
    project: "Brand System & Editorial",
    year: "2023",
    image:
      "https://images.unsplash.com/photo-1541689592655-f5f52825a3b8?w=700&h=420&fit=crop&auto=format",
    tags: ["Identity", "Film"],
  },
  {
    id: 4,
    client: "Meridian Architecture",
    project: "Web Experience & Identity",
    year: "2023",
    image:
      "https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=700&h=420&fit=crop&auto=format",
    tags: ["Identity", "Product"],
  },
];

const CLIENTS = [
  "Veyron Motors",
  "Axiom Capital",
  "Nocturne Fragrance",
  "Meridian Architecture",
  "Solaris Health",
  "Kova Studio",
  "Arden Group",
  "Lumina",
  "Phosphor Labs",
  "Reverie",
];

const AI_RESPONSES: Record<string, string> = {
  default:
    "I can help you scope the right services for your project, walk you through our process, or put together a custom bundle. What are you working on?",
  brand:
    "Our Cinematic Brand System is our most comprehensive identity offering. It covers logo architecture, motion language, and a full spatial system. Most clients pair it with Digital Experience or Campaign services. Want me to sketch a bundle?",
  digital:
    "The Digital Experience Design service covers end-to-end UX/UI — from discovery research through a delivered design system. We typically scope 12–16 weeks. Do you have an existing product, or are you starting fresh?",
  price:
    "Our services start at $18,000 for standalone engagements. Bundled projects typically see 15–20% savings. Would you like me to generate a custom bundle estimate based on your goals?",
  bundle:
    "Bundles are how our best work gets made. A Brand + Experience bundle, for example, runs around $36,000 and covers identity through launch. Tell me a bit about your timeline and I can suggest options.",
  timeline:
    "Timelines range from 6 weeks for focused campaigns to 20+ weeks for full platform builds. We can often accelerate for critical launches. What is your target go-live date?",
};

function getAIResponse(input: string): string {
  const lower = input.toLowerCase();
  if (lower.includes("brand") || lower.includes("identity") || lower.includes("logo"))
    return AI_RESPONSES.brand;
  if (lower.includes("digital") || lower.includes("web") || lower.includes("ux"))
    return AI_RESPONSES.digital;
  if (lower.includes("price") || lower.includes("cost") || lower.includes("much"))
    return AI_RESPONSES.price;
  if (lower.includes("bundle") || lower.includes("package") || lower.includes("combine"))
    return AI_RESPONSES.bundle;
  if (lower.includes("time") || lower.includes("week") || lower.includes("deadline"))
    return AI_RESPONSES.timeline;
  return AI_RESPONSES.default;
}

function formatPrice(n: number) {
  return "$" + n.toLocaleString("en-US");
}

function useInView(threshold = 0.12) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, visible };
}

// ── Nav ───────────────────────────────────────────────────────────────────────

function Nav({
  scrollY,
  onConciergeOpen,
}: {
  scrollY: number;
  onConciergeOpen: () => void;
}) {
  const scrolled = scrollY > 60;
  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-[#0A0908]/92 backdrop-blur-lg border-b border-[rgba(237,232,223,0.06)]"
          : ""
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-['DM_Mono'] text-xs text-[#C9A84C]">◆</span>
          <span className="font-['DM_Mono'] text-sm tracking-[0.28em] text-[#EDE8DF] uppercase font-medium">
            Stratum
          </span>
        </div>

        <div className="hidden md:flex items-center gap-9">
          {["Work", "Services", "Studio", "Demos"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="font-['DM_Mono'] text-[11px] tracking-[0.18em] text-[rgba(237,232,223,0.42)] hover:text-[#EDE8DF] transition-colors uppercase"
            >
              {item}
            </a>
          ))}
        </div>

        <button
          onClick={onConciergeOpen}
          className="flex items-center gap-2 bg-[#C9A84C] text-[#0A0908] px-4 py-2 font-['DM_Mono'] text-[11px] tracking-[0.15em] uppercase hover:bg-[#D4B865] transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          AI Concierge
        </button>
      </div>
    </nav>
  );
}

// ── Hero ──────────────────────────────────────────────────────────────────────

function HeroSection({ scrollY }: { scrollY: number }) {
  return (
    <section className="relative h-screen min-h-[680px] overflow-hidden flex items-center">
      {/* Deep parallax background layer */}
      <div
        className="absolute inset-0"
        style={{ transform: `translateY(${scrollY * 0.45}px)`, willChange: "transform" }}
      >
        <img
          src="https://images.unsplash.com/photo-1536240478700-b869ad10e2c6?w=1920&h=1200&fit=crop&auto=format"
          alt="Cinematic studio"
          className="w-full h-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A0908]/40 via-transparent to-[#0A0908]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0A0908]/70 via-transparent to-[#0A0908]/20" />
      </div>

      {/* Grain */}
      <div
        className="absolute inset-0 opacity-[0.028] pointer-events-none mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
          backgroundSize: "200px",
        }}
      />

      {/* Mid parallax accent line */}
      <div
        className="absolute right-[8%] top-1/4 w-px h-48 bg-gradient-to-b from-[#C9A84C]/40 to-transparent"
        style={{ transform: `translateY(${scrollY * 0.25}px)` }}
      />
      <div
        className="absolute right-[8%] top-1/4 w-[1px] h-48 bg-gradient-to-b from-transparent to-[#A8FF3E]/20"
        style={{ transform: `translateY(${scrollY * 0.35}px) translateX(32px)` }}
      />

      {/* Content — slower layer */}
      <div
        className="relative z-10 max-w-[1440px] mx-auto px-6 md:px-10 w-full"
        style={{ transform: `translateY(${scrollY * 0.12}px)`, willChange: "transform" }}
      >
        <div className="max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="flex items-center gap-3 mb-7"
          >
            <div className="w-8 h-px bg-[#C9A84C]" />
            <span className="font-['DM_Mono'] text-[10px] tracking-[0.38em] text-[#C9A84C] uppercase">
              Creative Agency — Est. 2019
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-[0.88] mb-3"
            style={{ fontSize: "clamp(58px,9.5vw,136px)" }}
          >
            We Make
          </motion.h1>
          <motion.h1
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="font-['Instrument_Serif'] italic leading-[0.88] mb-3"
            style={{ fontSize: "clamp(58px,9.5vw,136px)" }}
          >
            <span className="text-[#C9A84C]">Futures</span>
          </motion.h1>
          <motion.h1
            initial={{ opacity: 0, y: 44 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.1, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-[0.88]"
            style={{ fontSize: "clamp(58px,9.5vw,136px)" }}
          >
            Visible.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.75 }}
            className="font-['DM_Sans'] text-lg text-[rgba(237,232,223,0.52)] max-w-lg mt-9 leading-relaxed"
          >
            Stratum is a cinematic creative agency. We build brand systems,
            digital platforms, and film productions for companies that refuse to
            be ordinary.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.95 }}
            className="flex flex-wrap gap-4 mt-10"
          >
            <a
              href="#services"
              className="flex items-center gap-3 bg-[#EDE8DF] text-[#0A0908] px-7 py-3.5 font-['DM_Sans'] text-sm font-semibold hover:bg-white transition-colors group"
            >
              Explore Services
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
            <a
              href="#showcase"
              className="flex items-center gap-3 border border-[rgba(237,232,223,0.22)] text-[rgba(237,232,223,0.75)] px-7 py-3.5 font-['DM_Sans'] text-sm hover:border-[rgba(237,232,223,0.45)] hover:text-[#EDE8DF] transition-colors group"
            >
              <Play className="w-4 h-4" />
              View Our Work
            </a>
          </motion.div>
        </div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.3 }}
          className="flex gap-10 mt-20 flex-wrap"
        >
          {[
            { n: "120+", label: "Projects Delivered" },
            { n: "5", label: "Years Operating" },
            { n: "$2.4B", label: "Client Revenue Influenced" },
            { n: "3", label: "Global Studios" },
          ].map(({ n, label }) => (
            <div key={label}>
              <div className="font-['Instrument_Serif'] text-3xl text-[#EDE8DF] leading-none mb-1">
                {n}
              </div>
              <div className="font-['DM_Mono'] text-[9px] tracking-[0.25em] text-[rgba(237,232,223,0.3)] uppercase">
                {label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.8 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <span className="font-['DM_Mono'] text-[9px] tracking-[0.35em] text-[rgba(237,232,223,0.22)] uppercase">
          Scroll
        </span>
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
          className="w-px h-12 bg-gradient-to-b from-[rgba(201,168,76,0.5)] to-transparent"
        />
      </motion.div>
    </section>
  );
}

// ── Marquee ───────────────────────────────────────────────────────────────────

function MarqueeSection() {
  return (
    <>
      <style>{`
        @keyframes marquee { from { transform: translateX(0) } to { transform: translateX(-50%) } }
        .animate-marquee { animation: marquee 32s linear infinite; }
        ::-webkit-scrollbar { display: none; }
      `}</style>
      <div className="border-y border-[rgba(237,232,223,0.05)] py-4 overflow-hidden bg-[#0D0C0A]">
        <div className="flex gap-16 animate-marquee w-max">
          {[...CLIENTS, ...CLIENTS, ...CLIENTS].map((client, i) => (
            <span
              key={i}
              className="font-['DM_Mono'] text-[11px] tracking-[0.28em] text-[rgba(237,232,223,0.2)] uppercase whitespace-nowrap"
            >
              {client}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

// ── Product Card ──────────────────────────────────────────────────────────────

function ProductCard({
  product,
  inBundle,
  onToggleBundle,
}: {
  product: (typeof PRODUCTS)[0];
  inBundle: boolean;
  onToggleBundle: () => void;
}) {
  const [showDemo, setShowDemo] = useState(false);

  return (
    <>
      <div
        className="w-full bg-[#111009] border border-[rgba(237,232,223,0.07)] flex flex-col md:flex-row relative group overflow-hidden transition-all duration-300 hover:border-[rgba(237,232,223,0.14)]"
      >
        {/* Tag */}
        <div className="absolute top-4 right-4 z-10">
          <span
            className="font-['DM_Mono'] text-[9px] tracking-[0.25em] uppercase px-2.5 py-1"
            style={{
              background: product.accentColor + "1A",
              color: product.accentColor,
              border: `1px solid ${product.accentColor}40`,
            }}
          >
            {product.tag}
          </span>
        </div>

        {/* Demo image */}
        <div className="relative h-52 md:h-auto md:w-72 lg:w-96 flex-shrink-0 overflow-hidden bg-[#1A1814]">
          <img
            src={product.demoImage}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111009] via-[#111009]/10 to-transparent" />

          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowDemo(true);
            }}
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          >
            <div className="flex items-center gap-2 bg-[rgba(10,9,8,0.82)] backdrop-blur-sm border border-[rgba(237,232,223,0.18)] px-4 py-2.5">
              <Play className="w-3 h-3 text-[#C9A84C]" />
              <span className="font-['DM_Mono'] text-[10px] tracking-[0.18em] text-[#EDE8DF] uppercase">
                View Demo
              </span>
            </div>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 flex flex-col flex-1">
          <div className="font-['DM_Mono'] text-[9px] tracking-[0.32em] text-[rgba(237,232,223,0.3)] uppercase mb-2">
            {product.category}
          </div>
          <h3 className="font-['Instrument_Serif'] text-[22px] text-[#EDE8DF] leading-tight mb-3">
            {product.name}
          </h3>
          <p className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.45)] leading-relaxed mb-5 flex-1">
            {product.description}
          </p>

          <div className="grid grid-cols-2 gap-1.5 mb-5">
            {product.deliverables.map((d) => (
              <div key={d} className="flex items-center gap-2">
                <div
                  className="w-1 h-1 rounded-full flex-shrink-0"
                  style={{ background: product.accentColor }}
                />
                <span className="font-['DM_Mono'] text-[10px] text-[rgba(237,232,223,0.38)] tracking-wide">
                  {d}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-[rgba(237,232,223,0.06)] pt-4 mt-auto">
            <div>
              <div className="font-['DM_Mono'] text-[9px] tracking-[0.22em] text-[rgba(237,232,223,0.25)] uppercase mb-0.5">
                From
              </div>
              <div className="font-['Instrument_Serif'] text-2xl text-[#EDE8DF]">
                {formatPrice(product.price)}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onToggleBundle();
              }}
              className={`flex items-center gap-2 px-4 py-2 font-['DM_Mono'] text-[10px] tracking-[0.12em] uppercase transition-all duration-200 ${
                inBundle
                  ? "bg-[#A8FF3E] text-[#0A0908]"
                  : "border border-[rgba(237,232,223,0.18)] text-[rgba(237,232,223,0.55)] hover:border-[#C9A84C] hover:text-[#C9A84C]"
              }`}
            >
              {inBundle ? (
                <>
                  <Minus className="w-3 h-3" /> In Bundle
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" /> Bundle
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Demo modal */}
      <AnimatePresence>
        {showDemo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-6 md:p-12 bg-[rgba(10,9,8,0.94)] backdrop-blur-sm"
            onClick={() => setShowDemo(false)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 24 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 24 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-3xl bg-[#111009] border border-[rgba(237,232,223,0.1)] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-[rgba(237,232,223,0.06)]">
                <div>
                  <div className="font-['DM_Mono'] text-[9px] tracking-[0.3em] uppercase mb-1" style={{ color: product.accentColor }}>
                    {product.category} — Demo
                  </div>
                  <h4 className="font-['Instrument_Serif'] text-xl text-[#EDE8DF]">
                    {product.name}
                  </h4>
                </div>
                <button
                  onClick={() => setShowDemo(false)}
                  className="text-[rgba(237,232,223,0.3)] hover:text-[#EDE8DF] transition-colors p-1"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative">
                <img
                  src={product.demoImage}
                  alt={`${product.name} demo`}
                  className="w-full h-64 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#111009]/60 to-transparent" />
              </div>

              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h5 className="font-['DM_Mono'] text-[9px] tracking-[0.28em] text-[rgba(237,232,223,0.3)] uppercase mb-4">
                    What is Included
                  </h5>
                  <div className="space-y-2.5">
                    {product.deliverables.map((d) => (
                      <div key={d} className="flex items-center gap-2.5">
                        <ChevronRight className="w-3 h-3 flex-shrink-0" style={{ color: product.accentColor }} />
                        <span className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.65)]">
                          {d}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h5 className="font-['DM_Mono'] text-[9px] tracking-[0.28em] text-[rgba(237,232,223,0.3)] uppercase mb-4">
                    Investment
                  </h5>
                  <div className="font-['Instrument_Serif'] text-4xl text-[#EDE8DF] mb-1">
                    {formatPrice(product.price)}
                  </div>
                  <div className="font-['DM_Mono'] text-[10px] text-[rgba(237,232,223,0.28)] mb-5">
                    Starting price — custom scopes available
                  </div>
                  <button
                    onClick={() => {
                      onToggleBundle();
                      setShowDemo(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-[#C9A84C] text-[#0A0908] py-3 font-['DM_Mono'] text-[11px] tracking-[0.15em] uppercase hover:bg-[#D4B865] transition-colors"
                  >
                    <Package className="w-3.5 h-3.5" />
                    {inBundle ? "Remove from Bundle" : "Add to Bundle"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Products Section ──────────────────────────────────────────────────────────

function ProductsSection({
  bundle,
  onToggleBundle,
}: {
  bundle: number[];
  onToggleBundle: (id: number) => void;
}) {
  return (
    <section id="services" className="py-24">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 mb-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-6 h-px bg-[#C9A84C]" />
              <span className="font-['DM_Mono'] text-[10px] tracking-[0.35em] text-[#C9A84C] uppercase">
                02 — Services
              </span>
            </div>
            <h2
              className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-tight"
              style={{ fontSize: "clamp(38px,5vw,72px)" }}
            >
              Our Capabilities
            </h2>
          </div>
          <p className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.38)] max-w-xs leading-relaxed md:text-right hidden md:block">
            Select services to build your custom bundle. Bundled projects receive
            priority scheduling and 15–20% volume savings.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 px-6 md:px-10">
        {PRODUCTS.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            inBundle={bundle.includes(product.id)}
            onToggleBundle={() => onToggleBundle(product.id)}
          />
        ))}

        {/* Custom scope card */}
        <div className="w-full border border-dashed border-[rgba(237,232,223,0.1)] flex flex-col md:flex-row items-center justify-center gap-5 p-8 text-center md:text-left">
          <div className="w-10 h-10 border border-[rgba(237,232,223,0.12)] flex items-center justify-center flex-shrink-0">
            <Plus className="w-4 h-4 text-[rgba(237,232,223,0.3)]" />
          </div>
          <p className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.3)] leading-relaxed">
            Need something outside these scopes? Talk to our concierge.
          </p>
          <button className="font-['DM_Mono'] text-[10px] tracking-[0.22em] uppercase text-[#C9A84C] hover:text-[#D4B865] transition-colors md:ml-auto flex-shrink-0">
            Custom Scope →
          </button>
        </div>
      </div>
    </section>
  );
}

// ── Showcase ──────────────────────────────────────────────────────────────────

function ShowcaseSection() {
  const { ref, visible } = useInView();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      id="showcase"
      className="py-24 border-t border-[rgba(237,232,223,0.05)]"
    >
      <div className="max-w-[1440px] mx-auto px-6 md:px-10">
        <div className="mb-14">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-6 h-px bg-[#C9A84C]" />
            <span className="font-['DM_Mono'] text-[10px] tracking-[0.35em] text-[#C9A84C] uppercase">
              03 — Selected Work
            </span>
          </div>
          <h2
            className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-tight"
            style={{ fontSize: "clamp(38px,5vw,72px)" }}
          >
            Featured Projects
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Hero feature */}
          <motion.div
            className="md:col-span-7 relative overflow-hidden group cursor-pointer"
            initial={{ opacity: 0, y: 32 }}
            animate={visible ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="relative overflow-hidden bg-[#1A1814]" style={{ height: "clamp(380px,45vw,560px)" }}>
              <img
                src={SHOWCASE[0].image}
                alt={SHOWCASE[0].client}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-65"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908]/90 via-[#0A0908]/15 to-transparent" />

              <div className="absolute top-5 right-5 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-8 h-8 border border-[rgba(237,232,223,0.3)] flex items-center justify-center">
                  <ExternalLink className="w-3.5 h-3.5 text-[rgba(237,232,223,0.7)]" />
                </div>
              </div>

              <div className="absolute bottom-0 left-0 p-7">
                <div className="flex gap-2 mb-3 flex-wrap">
                  {SHOWCASE[0].tags.map((t) => (
                    <span
                      key={t}
                      className="font-['DM_Mono'] text-[9px] tracking-[0.2em] text-[rgba(237,232,223,0.5)] uppercase border border-[rgba(237,232,223,0.14)] px-2 py-0.5"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <h3 className="font-['Instrument_Serif'] text-3xl text-[#EDE8DF] mb-1">
                  {SHOWCASE[0].client}
                </h3>
                <p className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.5)]">
                  {SHOWCASE[0].project}
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right column — stacked */}
          <div className="md:col-span-5 flex flex-col gap-5">
            {SHOWCASE.slice(1).map((item, i) => (
              <motion.div
                key={item.id}
                className="relative overflow-hidden group cursor-pointer flex-1"
                initial={{ opacity: 0, y: 32 }}
                animate={visible ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.9, delay: (i + 1) * 0.12, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="relative h-40 overflow-hidden bg-[#1A1814]">
                  <img
                    src={item.image}
                    alt={item.client}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-65"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908]/88 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 p-4 flex items-end justify-between w-full">
                    <div>
                      <h4 className="font-['Instrument_Serif'] text-lg text-[#EDE8DF] leading-tight">
                        {item.client}
                      </h4>
                      <p className="font-['DM_Mono'] text-[9px] tracking-[0.18em] text-[rgba(237,232,223,0.42)] uppercase">
                        {item.project}
                      </p>
                    </div>
                    <span className="font-['DM_Mono'] text-[10px] text-[rgba(237,232,223,0.25)]">
                      {item.year}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ── Demo Section ──────────────────────────────────────────────────────────────

const DEMOS = [
  {
    label: "Brand In Motion",
    desc: "See how we build motion identity systems — from initial mark exploration through full animation grammar.",
    image: PRODUCTS[0].demoImage,
  },
  {
    label: "UX to Production",
    desc: "Walk through a full design-to-dev handoff workflow: research synthesis, wireframes, and the delivered system.",
    image: PRODUCTS[1].demoImage,
  },
  {
    label: "Campaign Architecture",
    desc: "Multi-channel campaign mapping from strategy through launch — with live metrics dashboard.",
    image: PRODUCTS[4].demoImage,
  },
];

function DemoSection() {
  const [active, setActive] = useState(0);
  const { ref, visible } = useInView();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      id="demos"
      className="py-24 border-t border-[rgba(237,232,223,0.05)] bg-[#0D0C0A]"
    >
      <div className="max-w-[1440px] mx-auto px-6 md:px-10">
        <div className="mb-14">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-6 h-px bg-[#C9A84C]" />
            <span className="font-['DM_Mono'] text-[10px] tracking-[0.35em] text-[#C9A84C] uppercase">
              04 — Demos
            </span>
          </div>
          <h2
            className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-tight"
            style={{ fontSize: "clamp(38px,5vw,72px)" }}
          >
            See It Working
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Tab list */}
          <div className="md:col-span-4 space-y-2">
            {DEMOS.map((demo, i) => (
              <motion.button
                key={i}
                onClick={() => setActive(i)}
                className={`w-full text-left p-5 border transition-all duration-200 ${
                  active === i
                    ? "border-[rgba(201,168,76,0.5)] bg-[#111009]"
                    : "border-[rgba(237,232,223,0.05)] hover:border-[rgba(237,232,223,0.12)] bg-transparent"
                }`}
                initial={{ opacity: 0, x: -20 }}
                animate={visible ? { opacity: 1, x: 0 } : {}}
                transition={{ delay: i * 0.1 }}
              >
                <div className="flex items-center gap-3 mb-2.5">
                  <span
                    className={`font-['DM_Mono'] text-[9px] tracking-[0.3em] transition-colors ${
                      active === i ? "text-[#C9A84C]" : "text-[rgba(237,232,223,0.2)]"
                    }`}
                  >
                    0{i + 1}
                  </span>
                  <div
                    className={`flex-1 h-px transition-colors ${
                      active === i ? "bg-[rgba(201,168,76,0.4)]" : "bg-[rgba(237,232,223,0.06)]"
                    }`}
                  />
                </div>
                <h4
                  className={`font-['Instrument_Serif'] text-xl mb-1.5 transition-colors leading-tight ${
                    active === i ? "text-[#EDE8DF]" : "text-[rgba(237,232,223,0.38)]"
                  }`}
                >
                  {demo.label}
                </h4>
                <p
                  className={`font-['DM_Sans'] text-xs leading-relaxed transition-colors ${
                    active === i ? "text-[rgba(237,232,223,0.5)]" : "text-[rgba(237,232,223,0.2)]"
                  }`}
                >
                  {demo.desc}
                </p>
              </motion.button>
            ))}
          </div>

          {/* Preview */}
          <motion.div
            className="md:col-span-8"
            initial={{ opacity: 0, y: 24 }}
            animate={visible ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.3 }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28 }}
                className="relative overflow-hidden bg-[#1A1814]"
              >
                <img
                  src={DEMOS[active].image}
                  alt={DEMOS[active].label}
                  className="w-full object-cover opacity-80"
                  style={{ height: "clamp(280px,32vw,420px)" }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908]/70 to-transparent" />

                <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-[rgba(201,168,76,0.12)] border border-[rgba(201,168,76,0.25)] flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 text-[#C9A84C]" />
                    </div>
                    <div>
                      <div className="font-['Instrument_Serif'] text-lg text-[#EDE8DF] leading-none mb-0.5">
                        {DEMOS[active].label}
                      </div>
                      <div className="font-['DM_Mono'] text-[9px] tracking-[0.2em] text-[rgba(237,232,223,0.35)] uppercase">
                        Interactive Demo
                      </div>
                    </div>
                  </div>
                  <button className="flex items-center gap-2 border border-[rgba(237,232,223,0.15)] px-4 py-2 font-['DM_Mono'] text-[10px] tracking-[0.15em] text-[rgba(237,232,223,0.5)] uppercase hover:border-[rgba(237,232,223,0.35)] hover:text-[rgba(237,232,223,0.8)] transition-colors">
                    Launch
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Progress dots */}
            <div className="flex gap-2 mt-4">
              {DEMOS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActive(i)}
                  className={`h-px flex-1 transition-all duration-300 ${
                    i === active ? "bg-[#C9A84C]" : "bg-[rgba(237,232,223,0.12)]"
                  }`}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

// ── Concierge Teaser ──────────────────────────────────────────────────────────

function ConciergeTeaser({ onOpen }: { onOpen: () => void }) {
  const { ref, visible } = useInView();

  return (
    <section
      ref={ref as React.RefObject<HTMLElement>}
      className="py-24 border-t border-[rgba(237,232,223,0.05)]"
    >
      <div className="max-w-[1440px] mx-auto px-6 md:px-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={visible ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.9 }}
          className="relative overflow-hidden border border-[rgba(237,232,223,0.08)] bg-[#111009] p-10 md:p-16"
        >
          <div className="absolute top-0 right-0 w-80 h-80 bg-[#A8FF3E]/4 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#C9A84C]/5 rounded-full blur-3xl pointer-events-none" />

          {/* Corner marks */}
          <div className="absolute top-4 left-4 w-5 h-5 border-t border-l border-[rgba(237,232,223,0.12)]" />
          <div className="absolute top-4 right-4 w-5 h-5 border-t border-r border-[rgba(237,232,223,0.12)]" />
          <div className="absolute bottom-4 left-4 w-5 h-5 border-b border-l border-[rgba(237,232,223,0.12)]" />
          <div className="absolute bottom-4 right-4 w-5 h-5 border-b border-r border-[rgba(237,232,223,0.12)]" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-10">
            <div className="max-w-xl">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 bg-[#A8FF3E]/10 border border-[#A8FF3E]/22 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 text-[#A8FF3E]" />
                </div>
                <span className="font-['DM_Mono'] text-[10px] tracking-[0.32em] text-[#A8FF3E] uppercase">
                  AI Concierge
                </span>
              </div>
              <h2
                className="font-['Instrument_Serif'] italic text-[#EDE8DF] leading-tight mb-4"
                style={{ fontSize: "clamp(30px,4vw,56px)" }}
              >
                Not Sure Where<br />to Start?
              </h2>
              <p className="font-['DM_Sans'] text-base text-[rgba(237,232,223,0.45)] leading-relaxed">
                Our AI concierge scopes your project, suggests the right bundle,
                and walks you through our process — instantly, any time of day.
              </p>
            </div>
            <button
              onClick={onOpen}
              className="flex-shrink-0 flex items-center gap-3 bg-[#A8FF3E] text-[#0A0908] px-8 py-4 font-['DM_Mono'] text-[11px] tracking-[0.18em] uppercase hover:bg-[#B8FF55] transition-colors group"
            >
              <MessageSquare className="w-4 h-4" />
              Start Conversation
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ── Bundle Bar ────────────────────────────────────────────────────────────────

function BundleBar({
  bundle,
  onRemove,
  onClear,
}: {
  bundle: number[];
  onRemove: (id: number) => void;
  onClear: () => void;
}) {
  const items = PRODUCTS.filter((p) => bundle.includes(p.id));
  const total = items.reduce((s, p) => s + p.price, 0);
  const savings = Math.round(total * 0.17);

  return (
    <AnimatePresence>
      {bundle.length > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 340, damping: 32 }}
          className="fixed bottom-0 left-0 right-0 z-40 bg-[#111009]/96 backdrop-blur-md border-t border-[rgba(237,232,223,0.1)] px-6 md:px-10 py-4"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-6 flex-wrap">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2 flex-shrink-0">
                <Package className="w-4 h-4 text-[#C9A84C]" />
                <span className="font-['DM_Mono'] text-[10px] tracking-[0.22em] text-[rgba(237,232,223,0.4)] uppercase">
                  Bundle ({bundle.length})
                </span>
              </div>
              <div className="flex gap-2 flex-wrap">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1.5 bg-[rgba(237,232,223,0.04)] border border-[rgba(237,232,223,0.08)] px-2.5 py-1"
                  >
                    <span className="font-['DM_Sans'] text-xs text-[rgba(237,232,223,0.65)]">
                      {item.name}
                    </span>
                    <button
                      onClick={() => onRemove(item.id)}
                      className="text-[rgba(237,232,223,0.25)] hover:text-[rgba(237,232,223,0.6)] transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-5 flex-shrink-0">
              <div className="text-right">
                <div className="font-['DM_Mono'] text-[9px] tracking-[0.22em] text-[#A8FF3E] uppercase">
                  Save ~{formatPrice(savings)}
                </div>
                <div className="font-['Instrument_Serif'] text-2xl text-[#EDE8DF]">
                  {formatPrice(total - savings)}
                </div>
              </div>
              <button className="flex items-center gap-2 bg-[#C9A84C] text-[#0A0908] px-6 py-2.5 font-['DM_Mono'] text-[11px] tracking-[0.15em] uppercase hover:bg-[#D4B865] transition-colors">
                Request Quote
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onClear}
                className="font-['DM_Mono'] text-[9px] tracking-[0.18em] text-[rgba(237,232,223,0.22)] uppercase hover:text-[rgba(237,232,223,0.5)] transition-colors"
              >
                Clear
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── AI Concierge ──────────────────────────────────────────────────────────────

interface Msg {
  role: "user" | "ai";
  text: string;
  id: number;
}

function AIConcierge({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "ai",
      text: "Hello — I am the Stratum concierge. I can help you scope a project, suggest a bundle, or walk you through our process. What are you working on?",
      id: 0,
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(1);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const send = useCallback(() => {
    if (!input.trim() || typing) return;
    const userMsg: Msg = { role: "user", text: input, id: idRef.current++ };
    setMessages((m) => [...m, userMsg]);
    const captured = input;
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const response = getAIResponse(captured);
      setTyping(false);
      setMessages((m) => [...m, { role: "ai", text: response, id: idRef.current++ }]);
    }, 1100 + Math.random() * 700);
  }, [input, typing]);

  const quickPrompts = ["Scope a brand project", "Build a bundle", "Timeline & pricing"];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[rgba(10,9,8,0.65)] backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-[440px] bg-[#111009] border-l border-[rgba(237,232,223,0.08)] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[rgba(237,232,223,0.06)]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#A8FF3E]/10 border border-[#A8FF3E]/20 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-[#A8FF3E]" />
                </div>
                <div>
                  <div className="font-['DM_Sans'] text-sm text-[#EDE8DF] font-medium">
                    AI Concierge
                  </div>
                  <div className="flex items-center gap-1.5">
                    <motion.div
                      animate={{ opacity: [1, 0.4, 1] }}
                      transition={{ repeat: Infinity, duration: 2 }}
                      className="w-1.5 h-1.5 rounded-full bg-[#A8FF3E]"
                    />
                    <span className="font-['DM_Mono'] text-[9px] tracking-[0.22em] text-[rgba(237,232,223,0.35)] uppercase">
                      Online
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={onClose}
                className="text-[rgba(237,232,223,0.28)] hover:text-[rgba(237,232,223,0.7)] transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-6 py-5 space-y-4"
              style={{ scrollbarWidth: "none" }}
            >
              {messages.map((msg) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] px-4 py-3 font-['DM_Sans'] text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#C9A84C] text-[#0A0908]"
                        : "bg-[rgba(237,232,223,0.04)] border border-[rgba(237,232,223,0.07)] text-[rgba(237,232,223,0.72)]"
                    }`}
                  >
                    {msg.text}
                  </div>
                </motion.div>
              ))}

              {typing && (
                <div className="flex justify-start">
                  <div className="bg-[rgba(237,232,223,0.04)] border border-[rgba(237,232,223,0.07)] px-4 py-3 flex gap-1.5 items-center">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-1.5 h-1.5 rounded-full bg-[rgba(237,232,223,0.35)]"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.1, delay: i * 0.22 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Quick prompts */}
            <div className="px-6 pb-3 flex gap-2 flex-wrap">
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => setInput(p)}
                  className="font-['DM_Mono'] text-[9px] tracking-[0.15em] uppercase border border-[rgba(237,232,223,0.08)] px-2.5 py-1.5 text-[rgba(237,232,223,0.35)] hover:text-[rgba(237,232,223,0.65)] hover:border-[rgba(237,232,223,0.18)] transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Input */}
            <div className="px-4 pb-5 pt-2 border-t border-[rgba(237,232,223,0.06)]">
              <div className="flex gap-2.5">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && send()}
                  placeholder="Ask about services, pricing, timelines..."
                  className="flex-1 bg-[rgba(237,232,223,0.04)] border border-[rgba(237,232,223,0.08)] px-4 py-2.5 font-['DM_Sans'] text-sm text-[#EDE8DF] placeholder-[rgba(237,232,223,0.18)] outline-none focus:border-[rgba(201,168,76,0.4)] transition-colors"
                />
                <button
                  onClick={send}
                  className="w-10 h-10 bg-[#C9A84C] flex items-center justify-center hover:bg-[#D4B865] transition-colors flex-shrink-0"
                >
                  <Send className="w-4 h-4 text-[#0A0908]" />
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────

function Footer() {
  return (
    <footer className="border-t border-[rgba(237,232,223,0.05)] py-16">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-16">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <span className="font-['DM_Mono'] text-xs text-[#C9A84C]">◆</span>
              <span className="font-['DM_Mono'] text-sm tracking-[0.28em] text-[#EDE8DF] uppercase">
                Stratum
              </span>
            </div>
            <p className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.3)] leading-relaxed max-w-[200px]">
              A cinematic creative agency making futures visible since 2019.
            </p>
          </div>

          {[
            {
              title: "Services",
              items: [
                "Brand Identity",
                "Digital Experience",
                "Motion & Film",
                "AI Platform",
                "Campaign Strategy",
              ],
            },
            {
              title: "Studio",
              items: ["About", "Process", "Case Studies", "Careers", "Press"],
            },
            {
              title: "Connect",
              items: [
                "hello@stratum.studio",
                "New York / London",
                "Instagram",
                "LinkedIn",
                "Twitter",
              ],
            },
          ].map((col) => (
            <div key={col.title}>
              <h5 className="font-['DM_Mono'] text-[9px] tracking-[0.35em] text-[rgba(237,232,223,0.22)] uppercase mb-4">
                {col.title}
              </h5>
              <ul className="space-y-2.5">
                {col.items.map((item) => (
                  <li key={item}>
                    <a
                      href="#"
                      className="font-['DM_Sans'] text-sm text-[rgba(237,232,223,0.38)] hover:text-[rgba(237,232,223,0.7)] transition-colors"
                    >
                      {item}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-t border-[rgba(237,232,223,0.05)] pt-8">
          <span className="font-['DM_Mono'] text-[9px] tracking-[0.22em] text-[rgba(237,232,223,0.18)] uppercase">
            © 2024 Stratum Creative Studio. All rights reserved.
          </span>
          <div className="flex gap-6">
            {["Privacy", "Terms", "Cookies"].map((item) => (
              <a
                key={item}
                href="#"
                className="font-['DM_Mono'] text-[9px] tracking-[0.22em] text-[rgba(237,232,223,0.18)] uppercase hover:text-[rgba(237,232,223,0.4)] transition-colors"
              >
                {item}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────

export default function App() {
  const [scrollY, setScrollY] = useState(0);
  const [bundle, setBundle] = useState<number[]>([]);
  const [aiOpen, setAiOpen] = useState(false);

  useEffect(() => {
    const handle = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handle, { passive: true });
    return () => window.removeEventListener("scroll", handle);
  }, []);

  const toggleBundle = useCallback((id: number) => {
    setBundle((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      <Nav scrollY={scrollY} onConciergeOpen={() => setAiOpen(true)} />
      <HeroSection scrollY={scrollY} />
      <MarqueeSection />
      <ProductsSection bundle={bundle} onToggleBundle={toggleBundle} />
      <ShowcaseSection />
      <DemoSection />
      <ConciergeTeaser onOpen={() => setAiOpen(true)} />
      <Footer />
      <BundleBar
        bundle={bundle}
        onRemove={(id) => setBundle((p) => p.filter((i) => i !== id))}
        onClear={() => setBundle([])}
      />
      <AIConcierge open={aiOpen} onClose={() => setAiOpen(false)} />
    </div>
  );
}
