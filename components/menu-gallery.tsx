"use client";

import { useRef, useState } from "react";

const images = Array.from({ length: 6 }, (_, index) => ({
  src: `/assets/menu/menu${index + 1}.png`,
  alt: `Menú semanal de Good Meals, imagen ${index + 1}`,
}));

export function MenuGallery() {
  const track = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);

  function scroll(direction: number) {
    const element = track.current;
    if (!element) return;
    const slideWidth = element.firstElementChild?.getBoundingClientRect().width ?? element.clientWidth;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * (slideWidth + gap), behavior: reduced ? "auto" : "smooth" });
  }

  return <>
    <section className="section-pad menu-showcase" id="menu">
      <div className="section-heading section-heading--split" data-reveal>
        <div><p className="eyebrow">Menú semanal</p><h2>Todos nuestros platos.</h2></div>
        <div className="carousel-controls" aria-label="Controles del carrusel de menú">
          <button className="carousel-button" type="button" onClick={() => scroll(-1)} aria-label="Ver menú anterior">‹</button>
          <button className="carousel-button" type="button" onClick={() => scroll(1)} aria-label="Ver menú siguiente">›</button>
        </div>
      </div>
      <div className="menu-carousel" data-reveal>
        <div ref={track} className="menu-carousel__track" tabIndex={0} aria-label="Carrusel de fotos del menú">
          {images.map((image, imageIndex) => <article className="menu-slide" key={image.src}>
            <button className="menu-slide__preview" type="button" aria-label={`Expand menu image ${imageIndex + 1}`}
              style={{ backgroundImage: `url('${image.src}')` }}
              onClick={() => { setIndex(imageIndex); dialog.current?.showModal(); }}>
              <span>Ver ampliada</span>
            </button>
          </article>)}
        </div>
      </div>
    </section>
    <dialog ref={dialog} className="menu-lightbox" aria-labelledby="menuLightboxTitle"
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          setIndex(current => (current + (event.key === "ArrowRight" ? 1 : images.length - 1)) % images.length);
        }
      }}>
      <div className="menu-lightbox__frame">
        <div className="menu-lightbox__header">
          <p id="menuLightboxTitle">Vista ampliada del menu</p>
          <button className="menu-lightbox__close" type="button" autoFocus onClick={() => dialog.current?.close()} aria-label="Cerrar vista ampliada">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <img className="menu-lightbox__image" src={images[index].src} alt={images[index].alt} />
        <p className="menu-lightbox__hint">Pulsa Escape o haz clic fuera de la imagen para cerrar.</p>
      </div>
    </dialog>
  </>;
}
