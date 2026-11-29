import { meals } from "@/lib/meals";
import { MealCard } from "@/components/meal-card";
import { SiteHeader } from "@/components/site-header";
import { ContactForm } from "@/components/contact-form";
import { MenuGallery } from "@/components/menu-gallery";
import { PageEffects } from "@/components/page-effects";
import { MealBuilder } from "@/components/meal-builder";
import { PlateInquiryProvider } from "@/components/plate-inquiry-provider";

export default function HomePage() {
  return (<>
    <PageEffects />

  <SiteHeader />

  <PlateInquiryProvider>
  <main>
    <section className="hero section-pad" id="top">
      <div className="hero__media" data-reveal>
        <div className="hero__image meal-photo" role="img" aria-label="Pollo al curry con arroz blanco en bandeja"
          style={{ backgroundImage: "url(/assets/meals/hero_img.jpg)" }}></div>
        <div className="hero__metric floating-card">
          <span>Desde</span>
          <strong>7€ por comida</strong>
        </div>
      </div>
      <div className="hero__content" data-reveal>
        <p className="eyebrow">Platos frescos por suscripción</p>
        <h1>Netflix, pero para la comida.</h1>
        <p className="hero__lede">Suscríbete una vez, elige tu menú semanal, y recibe comidas hechas por chefs, diseñadas
          para días ocupados, hábitos saludables y cero complicaciones.</p>
        <div className="hero__actions">
          <a className="button button--primary" href="#plans">Comieza tu suscripción</a>
          <a className="button button--secondary" href="#kitchen">Descubre los ingredientes</a>
        </div>
        <div className="proof-row" aria-label="Good Meals highlights">
          <span>Aprobado por nutricionistas</span>
          <span>Pausa en cualquier momento</span>
          <span>Entregado en frío</span>
        </div>
      </div>
      <div className="hero__word" aria-hidden="true">GOOD MEALS</div>
    </section>

    <MealBuilder />

    <section className="intro-band" data-reveal>
      <div>
        <p className="eyebrow">Una forma más tranquila de comer bien</p>
        <h2>Platos frescos semanales, gestionados en minutos.</h2>
      </div>
      <p>Good Meals trae la simplicidad de suscripción de tu servicio de streaming favorito a la parte de la vida que
        generalmente roba el tiempo: decidir qué cocinar.</p>
    </section>

    <section className="section-pad" id="how">
      <div className="section-heading" data-reveal>
        <p className="eyebrow">Cómo funciona</p>
        <h2>Tu semana, ya gestionada.</h2>
      </div>
      <div className="steps">
        <article className="step-card" data-reveal>
          <span>01</span>
          <h3>Elige tu plan</h3>
          <p>Selecciona la cantidad de comidas que se ajuste a tu semana, desde una cobertura más ligera hasta días
            completos.</p>
        </article>
        <article className="step-card" data-reveal>
          <span>02</span>
          <h3>Selecciona tus comidas</h3>
          <p>Construye un menú semanal en base a tus preferencias con opciones altas en proteína, bajas en grasa,
            cetogénicas, sin gluten y
            equilibradas.</p>
        </article>
        <article className="step-card" data-reveal>
          <span>03</span>
          <h3>Recibe entregas frescas</h3>
          <p>Las comidas llegan en frío en bandejas termoselladas listas para calentar y consumir.</p>
        </article>
        <article className="step-card" data-reveal>
          <span>04</span>
          <h3>Calienta y disfruta</h3>
          <p>Comidas de calidad restaurante están listas en tres minutos, sin necesidad de añadir pasos extra.</p>
        </article>
      </div>
    </section>

    <section className="section-pad dark-section" id="meals">
      <div className="section-heading section-heading--split" data-reveal>
        <div>
          <p className="eyebrow">Popular Meals</p>
          <h2>Menús hechos por chefs que hacen que comer saludable sea fácil.</h2>
        </div>
        <a className="button button--light" href="#plans">Añade comidas al plan</a>
      </div>
      <div className="meal-grid" tabIndex={0} role="region"
        aria-label="Comidas populares. Desliza horizontalmente para ver más platos.">
        {meals.map((meal) => <MealCard key={meal.slug} meal={meal} />)}
      </div>
    </section>

    <MenuGallery />

    <section className="section-pad why">
      <div className="section-heading" data-reveal>
        <p className="eyebrow">¿Por qué elegirnos?</p>
        <h2>Sistemas de comida premium para personas con agendas ocupadas.</h2>
      </div>
      <div className="why-grid">
        <article data-reveal>
          <h3>Comidas preparadas por chefs</h3>
          <p>Cada menú es construido por profesionales culinarios para garantizar sabor, y textura.</p>
        </article>
        <article data-reveal>
          <h3>Ingredientes frescos</h3>
          <p>Comidas sazonadas, proteinas limpias, y granos enteros son preparados de manera fresca cada semana.</p>
        </article>
        <article data-reveal>
          <h3>Aprobadas por nutricionistas</h3>
          <p>Los macros son claros, las porciones están equilibradas, y cada comida está diseñada para aportar energía
            constante.</p>
        </article>
        <article data-reveal>
          <h3>Subscripciones flexibles</h3>
          <p>Salta semanas, pausa, intercambia comidas, o cambia tu recuento.</p>
        </article>
        <article data-reveal>
          <h3>Cancela en cualquier momento</h3>
          <p>No hay compromiso a largo plazo. Good Meals está diseñado para adaptarse a tu vida, no para atraparte
            dentro de un plan.</p>
        </article>
        <article data-reveal>
          <h3>Empaquetado ecológico</h3>
          <p>Traslados reciclables y forros aislantes protegen la frescura mientras reducen el desperdicio innecesario.
          </p>
        </article>
      </div>
    </section>

    <section className="section-pad plans" id="plans">
      <div className="section-heading" data-reveal>
        <p className="eyebrow">Planes de suscripción</p>
        <h2>Selecciona tu plan mensual.</h2>
      </div>
      <div className="plan-grid" tabIndex={0} role="region"
        aria-label="Planes de suscripción. Desliza horizontalmente para comparar los planes.">
        <article className="plan-card" data-reveal>
          <p className="plan-card__label">Básico</p>
          <h3>5 comidas/semana</h3>
          <p className="price">7.50€ <span>Por comida</span></p>
          <ul>
            <li>Ideal para cubrir el almuerzo.</li>
            <li>Menú seleccionado entre más de 43 platos.</li>
            <li>Pausa o salta cuando quieras.</li>
            <li>37.50€/semana</li>
          </ul>
          <a className="button button--secondary" href="#contact">Comenzar Básico</a>
        </article>
        <article className="plan-card plan-card--featured" data-reveal>
          <div className="recommended">Recomendado</div>
          <p className="plan-card__label">Premium</p>
          <h3>10 comidas/semana</h3>
          <p className="price">7.30€ <span>por comida</span></p>
          <ul>
            <li>Todas las ventajas del plan Básico.</li>
            <li>El mejor plan para complementar los fines de semana.</li>
            <li>Prioridad de acceso a nuevas recetas.</li>
            <li>73€/semana</li>
          </ul>
          <a className="button button--primary" href="#contact">Comenzar Premium</a>
        </article>
        <article className="plan-card" data-reveal>
          <p className="plan-card__label">Ultra</p>
          <h3>14 comidas/semana</h3>
          <p className="price">7€ <span>por comida</span></p>
          <ul>
            <li>Todas las ventajas del plan Premium.</li>
            <li>Tu semana completa de comidas.</li>
            <li>Hecho para no fallar en tus metas.</li>
            <li>98€/semana</li>
          </ul>
          <a className="button button--secondary" href="#contact">Comenzar Ultra</a>
        </article>
      </div>
      <div className="compare" data-reveal>
        <span>Siempre cabe la posibilidad de pedir comidas individuales al precio que aparece en el menú.</span>
      </div>
    </section>

    <section className="section-pad">
      <div className="section-heading" data-reveal>
        <p className="eyebrow">Historias de nuestros clientes</p>
        <h2>Más tiempo, mejor comida, y menos problemas.</h2>
      </div>
      <div className="testimonial-grid" tabIndex={0} role="region"
        aria-label="Historias de nuestros clientes. Desliza horizontalmente para leer más opiniones.">
        <article className="testimonial-card" data-reveal>
          <div className="avatar">OH</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>"Encantada es poco! Es difícil encontrar un servicio donde se note tanto el cariño y la preocupación por el
            cliente. Néstor es una maravilla; se nota el cuidado que pone en cada plato y el servicio es simplemente
            excelente.

            Como persona celíaca, siempre voy con miedo, pero GoodMeals es el único lugar donde me fío al 100%. Sus
            platos tienen toda la información sobre alérgenos bien detallada , y puedo disfrutar de una comida casera
            súper rica con la tranquilidad total de que me sentará de maravilla.

            Esta semana incluso me sorprendió con un plato que me transportó directamente a la cocina de mi abuela. Es
            mucho más que comida a domicilio; es calidad, seguridad y sabor de hogar. Totalmente recomendados!"</p>
          <strong>Omayra F. H.</strong>
        </article>
        <article className="testimonial-card" data-reveal>
          <div className="avatar">AO</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>"Comida excelente a un precio muy asequible, todos los platos están riquísimos y hechos de manera exquisita
            con todo lujo de detalles. El trato y la facilidad es inmejorable. Totalmente recomendable."</p>
          <strong>Aridane Ortiz</strong>
        </article>
        <article className="testimonial-card" data-reveal>
          <div className="avatar">SR</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>"Me quedé encantada con todo lo que pedí, calidad-precio top!
            La merluza en su punto, el pollo teriyaki y al curry, la lasaña de carne uuff la mejor que he probado en
            mucho tiempo.
            Sin duda volveré a pedir en GooDMeals.
            ¡Si todavía no lo has probado, te lo Recomiendo!
            Y te lo llevan a casa, comodísimo.

            Gracias Néstor por tu trato y buen hacer."</p>
          <strong>Silvia Ramirez Jimenez</strong>
        </article>
        <article className="testimonial-card" data-reveal>
          <div className="avatar">AC</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>"Estoy encantada con la variedad y calidad de las comidas que ofrecen en GoodMeals. Me pedí varias opciones
            y todas estaban deliciosas. Los ingredientes se ven frescos y el sabor es casero, ideal para quienes buscan
            una opción rápida y nutritiva. Además, las porciones son generosas. ¡Definitivamente repetiré!🫶🏻🫶🏻"</p>
          <strong>Aitana Carreño</strong>
        </article>
        <article className="testimonial-card" data-reveal>
          <div className="avatar">MR</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>" ¡Una experiencia gastronómica excepcional en la comodidad de mi hogar!

            Recientemente pedí comida a domicilio de GoodMeals y quedé gratamente sorprendido. Desde el primer momento,
            el proceso de pedido fue fácil y rápido, con una amplia variedad de opciones en el menú para satisfacer
            todos los gustos.

            La comida llegó en el tiempo estimado. Los platos estaban perfectamente empaquetados, manteniendo la
            frescura y presentación como si estuviera en el mismo restaurante."</p>
          <strong>Marcos Rodríguez García</strong>
        </article>
        <article className="testimonial-card" data-reveal>
          <div className="avatar">CA</div>
          <div className="stars" aria-label="5 out of 5 stars">★★★★★</div>
          <p>"Sin duda alguna este sitio ha sido todo un descubrimiento para mí. Ya he probado las albóndigas con salsa
            de champiñones, el pollo caprese y la lasaña... Todo está riquísimo!!
            Seguiré pidiendo y probando los demás platos porque la calidad precio merece muchísimo muchísimo la pena 😋"
          </p>
          <strong>Cristina Acosta</strong>
        </article>
      </div>
    </section>

    <section className="section-pad faq" id="faq">
      <div className="section-heading" data-reveal>
        <p className="eyebrow">PREGUNTAS FRECUENTES</p>
        <h2>Aclaramos tus dudas.</h2>
      </div>
      <div className="faq-list">
        <details data-reveal>
          <summary>¿Puedo pausar o cancelar en cualquier momento?</summary>
          <p>Sí. Puedes pausar, saltar, cambiar la cantidad de comidas o cancelar tu cuenta antes del corte semanal.</p>
        </details>
        <details data-reveal>
          <summary>¿Son las comidas frescas o congeladas?</summary>
          <p>Las comidas se entregan frescas y en frío. Están diseñadas para recalentarse maravillosamente en unos tres
            minutos.</p>
        </details>
        <details data-reveal>
          <summary>¿Cuándo llegan las entregas?</summary>
          <p>Los clientes reciben sus comidas lunes por la tarde o martes a lo largo de la mañana, en función
            a la zona de reparto.</p>
        </details>
        <details data-reveal>
          <summary>¿Hacen entregas a diferentes islas?</summary>
          <p>Sí, hacemos entregas a Gran Canaria, Tenerife, Fuerteventura y Lanzarote.</p>
        </details>
        <details data-reveal>
          <summary>¿Cuál es la fecha de vencimiento de las comidas?</summary>
          <p>Todos nuestros platos tienen una fecha de vencimiento de 11 días en nevera, aunque siempre se pueden
            congelar para extender su vida útil.</p>
        </details>
        <details data-reveal>
          <summary>¿Cuáles son los métodos de pago aceptados?</summary>
          <p>Aceptamos pagos con tarjeta o bizum a través de un link de pago, efectivo y transferencias
            bancarias.</p>
        </details>
      </div>
    </section>

    <section className="section-pad contact" id="contact">
      <div className="contact__intro" data-reveal>
        <p className="eyebrow">Contacto</p>
        <h2>Cuéntanos qué necesitas para comer mejor esta semana.</h2>
        <p>Déjanos tus datos y tu mensaje. El equipo de Good Meals revisará tu solicitud y te responderá con una
          propuesta clara.</p>
        <div className="contact__details">
          <span>info@goodmeals.es</span>
          <span>+34 697 797 233</span>
        </div>
      </div>
      <ContactForm />
    </section>
  </main>
  </PlateInquiryProvider>

  <footer className="site-footer">
    <div className="footer-top">
      <div>
        <h2>¿Listo para mejorar tu semana?</h2>
        <p>Prueba nuestros platos frescos hechos por chefs y entregados semanalmente, y gestiona
          todo desde una sola suscripción.</p>
      </div>
      <div className="newsletter">
        <p>Suscríbete a nuestras novedades</p>
        <a className="button button--secondary" href="#contact">Solicitar novedades</a>
      </div>
    </div>
    <div className="footer-word">GOOD MEALS</div>
    <div className="footer-bottom">
      <span>info@goodmeals.es</span>
      <nav aria-label="Footer navigation">
        <a href="#top">Home</a>
        <a href="#meals">Popular Meals</a>
        <a href="#menu">Menu</a>
        <a href="#plans">Plans</a>
        <a href="#faq">FAQ</a>
        <a href="#contact">Contact</a>
      </nav>
      <span>
        <a target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/good.meals_">Instagram</a>
        / <a target="_blank" rel="noopener noreferrer"
          href="https://api.whatsapp.com/send/?phone=34697797233&text&type=phone_number&app_absent=0">WhatsApp</a>
        / <a target="_blank" rel="noopener noreferrer" href="https://www.tiktok.com/@good.meals_">TikTok</a>
      </span>
      <span><a target="_blank" rel="noopener noreferrer" href="https://web7devs.com">Website by Web 7 Devs</a></span>
    </div>
  </footer>

  </>);
}
