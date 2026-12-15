var splide = new Splide(".slider__home", {
  classes: {
    arrows: "splide__arrows",
    arrow: "rounded-full",
    prev: "splide__arrow--prev absolute !left-2 top-1/2 transform -translate-y-1/2 scale-x-[1] min-w-[2.2rem] h-[2.2rem] border-0 flex items-center justify-center bg-black bg-opacity-50 shadow-sm focus:!outline-none [&>svg]:w-[1.3rem] [&>svg]:invert",
    next: "splide__arrow--next absolute !right-2 top-1/2 transform -translate-y-1/2 min-w-[2.2rem] h-[2.2rem] border-0 flex items-center justify-center shadow-sm focus:!outline-none [&>svg]:w-[1.3rem] bg-black bg-opacity-50 [&>svg]:invert",
    pagination:
      "splide__pagination flex border-[1px] !border-white !border-solid  gap-1 lg:bottom-0 -bottom-4 right-[20rem] transform translate-x-1/2",
    page: "splide__pagination__page border-2 border-white border-solid !bg-transparent w-4 h-4 shadow-md",
  },
  rewind: true,
  autoplay: "play",
  perPage: 1,
});
splide.mount();

const sliderContainer = document.querySelector("#sliderContainer");
const videoContainer = document.querySelector("#videoContainer");
const buttonShowInfo = document.querySelector("#showInfo");
const buttonShowVideo = document.querySelector("#ShowVIdeo");

function changeButton() {
  buttonShowInfo.addEventListener("click", () => {
    // Mostrar slider, ocultar video
    sliderContainer.classList.remove("opacity-0", "pointer-events-none");
    videoContainer.classList.add("opacity-0", "pointer-events-none");
  });

  buttonShowVideo.addEventListener("click", () => {
    // Mostrar video, ocultar slider
    videoContainer.classList.remove("opacity-0", "pointer-events-none");
    sliderContainer.classList.add("opacity-0", "pointer-events-none");
  });

  // Inicializar: mostrar video y ocultar slider correctamente
  videoContainer.classList.remove("opacity-0", "pointer-events-none");
  sliderContainer.classList.add("opacity-0", "pointer-events-none");
}

changeButton();
var splide = new Splide(".slider__tramites", {
  classes: {
    arrows: "splide__arrows",
    arrow: "rounded-full",
    prev: "splide__arrow--prev absolute top-1/2 transform -translate-y-1/2 md:-translate-x-1/2 scale-x-[1] min-w-[2.2rem] h-[2.2rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    next: "splide__arrow--next absolute top-1/2 transform -translate-y-1/2 md:translate-x-1/2 scale-x-[1] min-w-[2.2rem] h-[2.2rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    pagination: "splide__pagination ",
    page: "splide__pagination__page",
  },
  rewind: true,
  autoplay: "play",
  perPage: 4,
  perMove: 1,
  breakpoints: {
    640: { perPage: 1 },
    1024: { perPage: 2 },
  },
});
splide.mount();

var splide = new Splide(".slider__urgencias", {
  classes: {
    arrows: "splide__arrows",
    arrow: "rounded-full",
    prev: "splide__arrow--prev absolute top-1/2 transform -translate-y-1/2 scale-x-[1] min-w-[2.2rem] h-[2.2rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    next: "splide__arrow--next absolute top-1/2 transform -translate-y-1/2  scale-x-[1] min-w-[2.2rem] h-[2.2rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    pagination: "splide__pagination  ",
    page: "splide__pagination__page ",
  },
  rewind: true,
  autoplay: "play",
  perPage: 1,
});

splide.mount();

var splide = new Splide(".slider__news", {
  classes: {
    arrows: "splide__arrows ",
    arrow: "",
    prev: "splide__arrow--prev min-w-[2.5rem] min-h-[2.5rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    next: "splide__arrow--next min-w-[2.5rem] min-h-[2.5rem] flex items-center justify-center rounded-full border-2 border-primary-600 bg-white/80 shadow-lg hover:bg-primary-600 hover:text-white hover:scale-110 transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-primary-400 [&>svg]:w-[1rem] [&>svg]:h-[1rem]",
    pagination:
      "splide__pagination absolute !block  flex left-[3rem] -bottom-10 gap-2",
    page: "splide__pagination__page w-[1rem] h-[1rem] border-2 border-white bg-gray-600 mt-4 shadow-md rounded-full transition-all duration-300 hover:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-400",
  },
  rewind: true,
  autoplay: false,
  perPage: 3,
  perMove: 1,
  gap: "1rem",
  breakpoints: {
    640: { perPage: 1 },
    1024: { perPage: 3 },
  },
});
splide.mount();

var splide = new Splide(".eventos__slider", {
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
  perPage: 3,
  perMove: 1,
  gap: "1rem",
  breakpoints: {
    640: { perPage: 1 },
    1024: { perPage: 2 },
  },
});
splide.mount();

//Acordeon
document.addEventListener("DOMContentLoaded", () => {
  const accordions = document.querySelectorAll(".accordion");

  accordions.forEach((accordion) => {
    const headers = accordion.querySelectorAll(".accordion-header");

    headers.forEach((header) => {
      header.addEventListener("click", () => {
        const content = header.nextElementSibling;
        const icon = header.querySelector("i");

        const isOpen = content.classList.contains("open");

        // Cerrar todos los items de este acorde�n espec�fico
        accordion.querySelectorAll(".accordion-content").forEach((c) => {
          c.classList.remove("open");
          c.previousElementSibling.classList.remove("rotate");
        });

        // Si estaba cerrado, lo abrimos
        if (!isOpen) {
          content.classList.add("open");
          header.classList.add("rotate");
        }
      });
    });
  });
});
var splide = new Splide(".slider__patrocinadores", {
  classes: {
    arrows: "splide__arrows",
    prev: "splide__arrow--prev md:-left-10 [&>svg]:w-[25px] [&>svg]:h-[25px]",
    next: "splide__arrow--next md:-right-10 [&>svg]:w-[25px] [&>svg]:h-[25px]",
  },
  breakpoints: {
    768: {
      perPage: 1,
    },
    1024: {
      perPage: 3,
    },
  },
  perPage: 5,
  pagination: false,
  type: "loop",
  gap: "1rem",
  rewind: true,
  autoplay: "play",
  perMove: 1,
}).mount();

//Correcion ortografia, ver mas noticias
document.addEventListener("DOMContentLoaded", () => {
  const verMas = document.querySelectorAll(".textNoticia");
  verMas.forEach((element) => {
    element.textContent = "Ver más";
  });
});
