document.addEventListener("DOMContentLoaded", () => {
  const menuAnimations = {
    show: "slide-in-right",
    hide: "slide-out-right",
  };

  const menu = document.querySelector(".menu");
  const openMenuBtn = document.querySelector(".open-menu-btn");
  const closeMenuBtn = document.querySelector(".close-menu-btn");

  // Search and user container
  const header = document.getElementById("header");
  const headerContainer = document.getElementById("headerContainer");
  const headerC = document.getElementById("header-c");

  function handleResize() {
    setTimeout(() => {
      if (window.innerWidth < 1024) {
        if (!headerContainer.contains(header)) {
          header.classList.toggle("hidden");
          headerContainer.appendChild(header);
          headerC.innerHTML = "";
        }
      } else {
        if (!headerC.contains(header)) {
          headerC.appendChild(header);
        }
      }
    }, 10);
  }

  // Initial check
  handleResize();

  window.addEventListener("resize", handleResize);

  [openMenuBtn, closeMenuBtn].forEach((btn) => {
    btn.addEventListener("click", () => {
      menu.classList.toggle("open");
      if (window.innerWidth < 1024) {
        showCloseMenuMobile();
      }
      menu.style.transition = "transform 0.5s ease";
    });
  });

  function showCloseMenuMobile() {
    if (!menu.classList.contains(menuAnimations.show)) {
      menu.classList.add(menuAnimations.show);
      menu.classList.remove(menuAnimations.hide);
    } else {
      menu.classList.add(menuAnimations.hide);
      menu.classList.remove(menuAnimations.show);
    }
  }

  //Escudo en navbar
  const escudoNav = document.getElementById("escudoNav");

  // Crea un Intersection Observer
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          if (window.innerWidth > 1024) {
            escudoNav.classList.remove("lg:!hidden", "!hidden");
            escudoNav.nextElementSibling.classList.add("lg:!hidden");
          }
        } else {
          if (window.innerWidth > 1024) {
            escudoNav.classList.add("lg:!hidden", "!hidden");
            escudoNav.nextElementSibling.classList.remove("lg:!hidden");
          }
        }
      });
    },
    { threshold: 0 }
  );
  observer.observe(header);

  window.addEventListener("resize", () => {
    if (window.innerWidth < 1024) {
      escudoNav.classList.add("lg:!hidden", "!hidden");
    }
  });

});

