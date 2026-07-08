AOS.init({
  duration: 900,
  easing: "ease-out-cubic",
  once: true
});

if (typeof gsap !== "undefined") {
  const counters = document.querySelectorAll("[data-counter]");
  if (counters.length) {
    counters.forEach((counter) => {
      const target = Number(counter.dataset.counter || 0);
      const obj = { value: 0 };
      gsap.to(obj, {
        value: target,
        duration: 2,
        ease: "power2.out",
        onUpdate: () => {
          counter.textContent = Math.floor(obj.value);
        }
      });
    });
  }

  gsap.from(".hero-content > div", {
    opacity: 0,
    y: 30,
    duration: 1,
    stagger: 0.2
  });

  gsap.from("main", {
    opacity: 0,
    y: 20,
    duration: 0.8
  });
}
