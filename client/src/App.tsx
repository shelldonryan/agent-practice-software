import AdminPanel from './admin/AdminPanel';
import CallToAction from './components/CallToAction';
import ProductSection from './components/ProductSection';

export default function App() {
  if (/^\/admin\/?$/.test(window.location.pathname)) return <AdminPanel />;
  return (
    <>
      <header className="header"><div className="shell header-inner"><a className="brand" href="#inicio" aria-label="Casa Aurora, início"><span className="brand-mark" aria-hidden="true">✳</span><span>casa <strong>aurora</strong></span></a><nav aria-label="Navegação principal"><a href="#produtos">Produtos</a><a href="#sobre">Sobre</a><a href="#contato">Contato</a></nav></div></header>

      <main id="inicio">
        <section className="hero shell" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow"><span /> UM LUGAR PARA CHAMAR DE SEU</p>
            <h1 id="hero-title">A beleza mora <em>nos detalhes.</em></h1>
            <p className="intro">Objetos para casa que acolhem a rotina, celebram o simples e deixam cada cantinho mais seu.</p>
            <CallToAction label="Ver produtos" />
            <div className="hero-signature">
              <span className="sun" aria-hidden="true">✳</span>
              <span>CASA É ONDE<br />A VIDA ACONTECE</span>
            </div>
          </div>
          <div className="hero-art">
            <img src="/images/casa.svg" alt="Ilustração de um canto acolhedor com vaso, folhagens e objetos para casa" />
            <div className="art-caption"><span>UMA CASA COM ALMA</span><span>01 / 03</span></div>
          </div>
        </section>

        <ProductSection />

        <section id="sobre" className="about" aria-labelledby="about-title"><div className="shell about-inner"><div><p className="eyebrow"><span /> A NOSSA ESSÊNCIA</p><h2 id="about-title">Mais afeto em <em>cada escolha.</em></h2></div><div className="about-copy"><p>Acreditamos que uma casa acolhedora é feita aos poucos, com objetos que fazem sentido para quem vive nela.</p><div className="values"><div><span>01</span><h3>Beleza no simples</h3><p>Detalhes que tornam o cotidiano mais especial.</p></div><div><span>02</span><h3>Feito para durar</h3><p>Escolhas atemporais para acompanhar a sua história.</p></div></div></div></div></section>

        <section id="contato" className="closing shell" aria-labelledby="closing-title">
          <p className="eyebrow"><span /> CONTINUE EXPLORANDO</p>
          <h2 id="closing-title">Seu cantinho, <em>do seu jeito.</em></h2>
          <p>Inspire-se em pequenos detalhes para transformar a sua casa em um lugar ainda mais seu.</p>
          <CallToAction label="Conhecer os produtos" />
        </section>
      </main>

      <footer className="footer"><div className="shell footer-inner"><div><a className="brand" href="#inicio" aria-label="Casa Aurora, voltar ao início"><span className="brand-mark" aria-hidden="true">✳</span>casa <strong>aurora</strong></a><p>Objetos para viver bem.</p></div><p>Casa Aurora · Conteúdo ilustrativo</p></div></footer>
    </>
  );
}
