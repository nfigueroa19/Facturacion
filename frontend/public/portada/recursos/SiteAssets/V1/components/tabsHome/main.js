document.addEventListener("DOMContentLoaded", () => {
  const TAB_TITLE_LIST = document.querySelectorAll("#tab-title-list > li > button");
  const TAB_TITLE_LI = document.querySelectorAll("#tab-title-list > li");
  const TAB_CONTENT_LIST = document.querySelectorAll(".tab-content-list > li");
  const SEDE_BUTTONS = document.querySelectorAll(".btn-sede");

  let selectedTabIndex = 0;
  let selectedSede = SEDE_BUTTONS[0]?.dataset.sede || "";
  const ANIMATION_DURATION = 300;

  // 👉 Ocultar pestañas (botones) sin contenido para la sede actual
  const updateTabVisibility = () => {
    TAB_TITLE_LI.forEach((li, idx) => {
      const hasContent = Array.from(TAB_CONTENT_LIST).some(
        (item) => item.dataset.sede === selectedSede && parseInt(item.dataset.index) === idx
      );
      li.style.display = hasContent ? "" : "none";
    });

    // Asegurar que el tab seleccionado actual tenga contenido
    const currentVisible = Array.from(TAB_CONTENT_LIST).some(
      (li) => li.dataset.sede === selectedSede && parseInt(li.dataset.index) === selectedTabIndex
    );

    if (!currentVisible) {
      // Buscar el primer tab visible para esta sede
      const firstVisibleIndex = Array.from(TAB_TITLE_LI).findIndex((li, idx) => {
        return li.style.display !== "none";
      });
      if (firstVisibleIndex !== -1) {
        selectedTabIndex = firstVisibleIndex;
        TAB_TITLE_LIST.forEach((btn) => btn.classList.remove("active"));
        TAB_TITLE_LIST[firstVisibleIndex].classList.add("active");
      }
    }
  };

  // ✨ Mostrar contenido con animación
  const updateVisibleContent = () => {
    TAB_CONTENT_LIST.forEach((li) => {
      const sede = li.dataset.sede;
      const index = parseInt(li.dataset.index);

      if (sede === selectedSede && index === selectedTabIndex) {
        li.classList.remove("hidden", "fade-out");
        li.classList.add("fade-in");
        setTimeout(() => li.classList.remove("fade-in"), ANIMATION_DURATION);
      } else if (!li.classList.contains("hidden")) {
        li.classList.remove("fade-in");
        li.classList.add("fade-out");
        setTimeout(() => {
          li.classList.add("hidden");
          li.classList.remove("fade-out");
        }, ANIMATION_DURATION);
      }
    });
  };

  // ✅ Inicial: activar primer tab y sede
  if (TAB_TITLE_LIST.length > 0) TAB_TITLE_LIST[0].classList.add("active");
  if (SEDE_BUTTONS.length > 0) SEDE_BUTTONS[0].classList.add("active");

  updateTabVisibility();
  updateVisibleContent();

  // 🔁 Cambio de pestaña
  TAB_TITLE_LIST.forEach((tabTitle, index) => {
    tabTitle.addEventListener("click", () => {
      if (tabTitle.parentElement.style.display === "none") return; // prevenir clic en oculto

      TAB_TITLE_LIST.forEach((btn) => btn.classList.remove("active"));
      tabTitle.classList.add("active");
      selectedTabIndex = index;
      updateVisibleContent();
    });
  });

  // 🔁 Cambio de sede
  SEDE_BUTTONS.forEach((btn) => {
    btn.addEventListener("click", () => {
      SEDE_BUTTONS.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedSede = btn.dataset.sede;

      updateTabVisibility();
      updateVisibleContent();
    });
  });
});
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".splide__services").forEach((el) => {
    new Splide(el, {
      classes: {
        arrows: "splide__arrows ",
        arrow: "",
        prev: "splide__arrow--prev min-w-[2.5rem] min-h-[2.5rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
        next: "splide__arrow--next min-w-[2.5rem] min-h-[2.5rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
        pagination: "splide__pagination relative flex bottom-0 gap-2",
        page: "splide__pagination__page w-[1rem] h-[1rem] border-2 border-primary-600 bg-white/80 mt-4 shadow-md rounded-full transition-all duration-300 hover:bg-primary-600 hover:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-400",
      },
      rewind: true,
      autoplay: false,
      perPage: 2,
      perMove: 1,
      gap: "1rem",
      breakpoints: {
        640: { perPage: 1 },
        1024: { perPage: 2 },
      },
    }).mount();
  });
});
