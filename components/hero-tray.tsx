"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./hero-tray.css";

type HeroTrayProps = { src: string; mobileSrc?: string; alt: string; label?: string; brand?: string; imageAspectRatio?: number; paused?: boolean };
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export function HeroTray({ src, mobileSrc, alt, label = "(Descubrir)", brand, imageAspectRatio = .8, paused = false }: HeroTrayProps) {
  const sceneRef = useRef<HTMLButtonElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const motionRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const scene = sceneRef.current;
    const image = imageRef.current;
    const motion = motionRef.current;
    const follower = labelRef.current;
    if (!scene || !image || !motion || !follower) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let disposed = false;
    let ready = false;
    let near = false;
    let visible = false;
    let modalOpen = false;
    let frame: number | null = null;
    let previousTime = 0;
    let width = scene.clientWidth;
    let height = scene.clientHeight;
    let labelWidth = follower.offsetWidth;
    let labelHeight = follower.offsetHeight;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let labelX = width / 2;
    let labelY = height / 2;
    let targetLabelX = labelX;
    let targetLabelY = labelY;
    let labelShown = false;
    let latched = false;
    let pointerType = "";

    function canAnimate() {
      return ready && visible && !disposed && !paused && !document.hidden && !modalOpen && !reduced.matches;
    }

    function stop() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      previousTime = 0;
    }

    function draw() {
      motion!.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const left = clamp(labelX + 14, 8, Math.max(8, width - labelWidth - 8));
      const top = clamp(labelY - 22, 8, Math.max(8, height - labelHeight - 8));
      follower!.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    }

    function tick(now: number) {
      frame = null;
      if (!canAnimate()) { previousTime = 0; return; }
      const elapsed = previousTime ? now - previousTime : 1000 / 60;
      // Cap writes at 60 Hz while using actual elapsed time for both easing rates.
      if (elapsed < 1000 / 60 - .5) { frame = requestAnimationFrame(tick); return; }
      previousTime = now;
      const dt = Math.min(.1, elapsed / 1000);
      const targetX = -tx * .035 * width;
      const targetY = -ty * .035 * height;
      const imageEase = 1 - Math.exp(-5.5 * dt);
      const labelEase = 1 - Math.exp(-8 * dt);
      x += (targetX - x) * imageEase;
      y += (targetY - y) * imageEase;
      labelX += (targetLabelX - labelX) * labelEase;
      labelY += (targetLabelY - labelY) * labelEase;
      const imageMoving = Math.abs(targetX - x) + Math.abs(targetY - y) > .02;
      const labelMoving = labelShown && Math.abs(targetLabelX - labelX) + Math.abs(targetLabelY - labelY) > .1;
      if (!imageMoving) { x = targetX; y = targetY; }
      draw();
      if (imageMoving || labelMoving) frame = requestAnimationFrame(tick);
      else previousTime = 0;
    }

    function wake() {
      if (canAnimate() && frame === null) frame = requestAnimationFrame(tick);
    }

    function activate(active: boolean, showLabel = false) {
      scene!.dataset.active = String(active);
      labelShown = showLabel && !reduced.matches && !modalOpen && !document.hidden;
      scene!.dataset.following = String(labelShown);
    }

    function reset() {
      tx = 0;
      ty = 0;
      latched = false;
      setPressed(false);
      activate(false);
      wake();
    }

    function resize() {
      width = scene!.clientWidth;
      height = scene!.clientHeight;
      labelWidth = follower!.offsetWidth;
      labelHeight = follower!.offsetHeight;
      draw();
      wake();
    }

    function pointer(event: PointerEvent) {
      pointerType = event.pointerType;
      if (!fine.matches || event.pointerType === "touch" || reduced.matches || !ready) return;
      const rect = scene!.getBoundingClientRect();
      const localX = clamp((event.clientX - rect.left) / rect.width * width, 0, width);
      const localY = clamp((event.clientY - rect.top) / rect.height * height, 0, height);
      tx = clamp(localX / width * 2 - 1, -1, 1);
      ty = clamp(localY / height * 2 - 1, -1, 1);
      targetLabelX = localX;
      targetLabelY = localY;
      if (!labelShown) { labelX = localX; labelY = localY; }
      activate(true, true);
      wake();
    }

    function pointerDown(event: PointerEvent) { pointerType = event.pointerType; }
    function leave(event: PointerEvent) { if (event.pointerType !== "touch") reset(); }
    function focus() { activate(true); }
    function toggle() {
      latched = !latched;
      setPressed(latched);
      tx = latched && (!fine.matches || pointerType === "touch") ? .65 : 0;
      ty = latched && (!fine.matches || pointerType === "touch") ? -.45 : 0;
      activate(latched);
      wake();
    }
    function key(event: KeyboardEvent) {
      // Native button activation supplies Enter/Space clicks without double toggles.
      if (event.key === "Escape") { event.preventDefault(); reset(); }
      if (event.key === "Enter" || event.key === " ") pointerType = "keyboard";
    }

    function motionPreference() {
      stop();
      tx = ty = x = y = 0;
      draw();
      reset();
    }

    function suspend() {
      modalOpen = [...document.querySelectorAll('dialog[open], [aria-modal="true"]:not([hidden])')].some(element => element.getClientRects().length > 0);
      if (document.hidden || modalOpen) {
        labelShown = false;
        scene!.dataset.following = "false";
        stop();
      }
      else wake();
    }

    async function prepare() {
      if (ready || !near) return;
      try { await image!.decode(); } catch { /* Keep the browser's static image fallback. */ }
      await document.fonts.ready;
      if (disposed) return;
      ready = true;
      resize();
      wake();
    }

    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      near = entry.isIntersecting;
      if (near) void prepare();
    }, { rootMargin: "200px" });
    const visibilityObserver = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) wake();
      else { labelShown = false; scene!.dataset.following = "false"; stop(); }
    });
    const resizeObserver = new ResizeObserver(resize);
    const modalObserver = new MutationObserver(suspend);
    observer.observe(scene);
    visibilityObserver.observe(scene);
    resizeObserver.observe(scene);
    resizeObserver.observe(follower);
    modalObserver.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open", "aria-modal", "hidden"] });
    scene.addEventListener("pointerenter", pointer);
    scene.addEventListener("pointermove", pointer);
    scene.addEventListener("pointerdown", pointerDown);
    scene.addEventListener("pointerleave", leave);
    scene.addEventListener("focus", focus);
    scene.addEventListener("blur", reset);
    scene.addEventListener("click", toggle);
    scene.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", suspend);
    reduced.addEventListener("change", motionPreference);
    fine.addEventListener("change", reset);
    suspend();

    return () => {
      disposed = true;
      stop();
      observer.disconnect();
      visibilityObserver.disconnect();
      resizeObserver.disconnect();
      modalObserver.disconnect();
      scene.removeEventListener("pointerenter", pointer);
      scene.removeEventListener("pointermove", pointer);
      scene.removeEventListener("pointerdown", pointerDown);
      scene.removeEventListener("pointerleave", leave);
      scene.removeEventListener("focus", focus);
      scene.removeEventListener("blur", reset);
      scene.removeEventListener("click", toggle);
      scene.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", suspend);
      reduced.removeEventListener("change", motionPreference);
      fine.removeEventListener("change", reset);
    };
  }, [src, mobileSrc, paused]);

  return <div className="hero-tray-wrap">
    <button ref={sceneRef} className="hero__image hero-tray" type="button" aria-label={`Explorar: ${alt}`} aria-pressed={pressed} aria-describedby="hero-tray-hint" style={{ "--tray-aspect": imageAspectRatio } as CSSProperties}>
      <img className="hero-tray__backdrop" src={src} alt="" aria-hidden="true" decoding="async" draggable={false} />
      <div className="hero-tray__foreground"><div ref={motionRef} className="hero-tray__motion"><picture className="hero-tray__picture">{mobileSrc && <source media="(max-width: 980px)" srcSet={mobileSrc} />}<img ref={imageRef} className="hero-tray__photo" src={src} alt={alt} width={1200} height={Math.round(1200 / imageAspectRatio)} fetchPriority="high" decoding="async" draggable={false} /></picture></div></div>
      {brand && <span className="hero-tray__brand" aria-hidden="true">{brand}</span>}
      <span ref={labelRef} className="hero-tray__label" aria-hidden="true">{label}</span>
    </button>
    <p className="hero-tray__hint" id="hero-tray-hint">Toca la imagen para explorar.<span className="hero-tray__keyboard-hint"> Con el teclado, usa Intro o Espacio; Escape para volver.</span></p>
  </div>;
}
