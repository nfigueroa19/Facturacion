 //Configuración de colores generales

tailwind.config = {
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        gobColor: "#3366cc",
        gris: "#f2f2f2",
        grayColor: "#575656",
        greenFooter: "#319637",
        greenClear: "#a7c382",
        primaryColor: "#74b722",
        secondColor: "#24732b",
        thirdColor: "#171e5a",
        colorSecundario: "#95c11e",
        grisMail: "#808080",
        clearTramite: "#58dc581f",
        mainColor: "#128b37",
        darkColor: "#36c012",
        bgCalendar: "#f0f0ef",
        bgBienvenida: "#d4e3f3",
      },
      fontFamily: {
        ponjoung: ['"Ponjoung Medium"', "sans-serif"],
      },
      height: {
        400: "400px",
        cardsHeight: "270px",
        containerServices: "1235px",
        heightNews: "1412px",
        heightFirstNew: "700px",
        "95%": "95%",
      },
      width: {
        cardsWidth: "280px",
        400: "400px",
        639: "639px",
        1250: "1450px",
        containerCards: "1280px",
        1576: "1576px",
        "95%": "95%",
      },
      spacing: {
        "20px": "20px",
      },
    },
  },
};