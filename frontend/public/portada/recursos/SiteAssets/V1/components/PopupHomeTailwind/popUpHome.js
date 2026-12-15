//parametros de consulta de la biblioteca PopUp

const nombreBiblioteca = "PopUp";
//Title,Publicado,RutaImg,Url,NuevaPestana,Tamano,TipoPopUp&$orderby=Orden%20desc

const parametros = {
  id: "ID",
  Title: "Title",
  Publicado: "Publicado",
  RutaImg: "RutaImg",
  Url: "Url",
  NuevaPestana: "NuevaPestana",
  Tamano: "Tamano",
  TipoPopUp: "TipoPopUp",
  Orden: "Orden",
  fechaCreacion: "Created",
};
const URL_API = `${location.protocol}//${location.host}/_api/web/lists/getbytitle('${nombreBiblioteca}')/items?$select=${parametros.id},${parametros.Title},${parametros.Publicado},${parametros.RutaImg},${parametros.Url},${parametros.NuevaPestana},${parametros.Tamano},${parametros.TipoPopUp},${parametros.Orden},${parametros.fechaCreacion}&$orderby=${parametros.Orden} desc`;

(async function LoadPopUp() {
  try {
    const response = await fetch(URL_API, {
      method: "GET",
      headers: {
        Accept: "application/json; odata=verbose",
      },
    });
    const data = await response.json();
    // si hay información en la biblioteca enviame el array con los datos
    if (data?.d?.results?.length != 0) {
      paintPopUp(data.d.results);
    }
  } catch (error) {
    console.log(error);
  }

  function paintPopUp(array) {
    let popUps = [];
    // damos formato
    array.forEach((item) => {
      // si el popUp se encuentra publicado Publicado = true y se le ha dado un orden
      if (item.Publicado && item.Orden != null) {
        //denle un formato en especifico
        const newPopUp = {
          title: item.Title,
          NuevaPestana: item.NuevaPestana,
          src: item.RutaImg,
          size: item.Tamano,
          type: item.TipoPopUp,
          url: item.Url,
          orden: item.Orden,
          fechaCreado: item.Created,
        };
        //lleve este nuevo objeto al array
        popUps.push(newPopUp);
      }
    });
    //ordenamos nuevamente de menor a mayor
    popUps = popUps.sort((a, b) => {
      return a.orden - b.orden;
    });

    let position = 0;

    //Proceso de impresion del modal
    const animations = {
      show: "slide-in-top",
      hide: "slide-out-top",
    };

    paintSingleModal(popUps, position);

    function paintSingleModal(array, position) {
      // Verificar si la posición está dentro del rango del array
      if (position < array.length) {
        const item = array[position];

        // Crear el modal HTML
        const modal = document.createElement("section");
        modal.classList.add(
          "w-full",
          "h-screen",
          "bg-[#FFFFFF95]",
          "flex",
          "items-center",
          "px-6",
          "fixed",
          "top-0",
          "z-[9999]",
          animations.show,
        );
        modal.innerHTML = `
            <article class="bg-white w-full max-w-[650px]  rounded-lg p-6 lg:container mx-auto shadow-md ${obtainSize(
              item.size,
            )} flex flex-col gap-6 h-[90vh] md:h-5/6 relative overflow-y-auto">
              <div class="self-end flex gap-3 text-white font-semibold flex-wrap">
                <button class="bg-red-800 close-btn cursor-pointer text-white px-3 py-2 rounded-lg transition-all duration-500 hover:secondaryColor">X</button>
              </div>
              ${typePopUp(item)}
             
              <div class="flex flex-col gap-3 w-full">
                <span class="text-lg lg:text-xl font-bold">${item.title}</span>
               ${nuevaPestana(item)}
              </div>
            </article>
          `;

        // Agregar el modal al cuerpo del documento
        document.body.appendChild(modal);

        const nextBtn = modal.querySelector(".next-btn");
        const closeBtn = modal.querySelector(".close-btn");
        let isClosing = false;

        const closeModal = () => {
          if (isClosing) return;
          isClosing = true;
          modal.classList.remove(animations.show);
          modal.classList.add(animations.hide);
          setTimeout(() => {
            modal.remove(); // Eliminar el modal
            document.removeEventListener("keydown", onEscKeyDown);
          }, 2000);
        };

        const onEscKeyDown = (e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            closeModal();
          }
        };

        document.addEventListener("keydown", onEscKeyDown);

        // Cerrar al hacer clic en el fondo del modal (fuera del contenido)
        modal.addEventListener("click", (e) => {
          if (e.target === modal) {
            closeModal();
          }
        });
        // Agregar evento al botón "Cerrar"
        if (closeBtn) {
          closeBtn.addEventListener("click", (e) => {
            e.preventDefault();
            closeModal();
          });
        }

        // Agregar evento al botón "Siguiente"
        if (nextBtn) {
          nextBtn.addEventListener("click", (e) => {
            e.preventDefault();
            document.removeEventListener("keydown", onEscKeyDown);
            modal.remove(); // Eliminar el modal actual
            paintSingleModal(array, position + 1); // Mostrar el siguiente elemento
          });
        }

        // Si es el último elemento, deshabilitar el botón "Siguiente" y cambiar el estilo del modal
        if (position === array.length - 1) {
          nextBtn.disabled = true;
          nextBtn.classList.add("cursor-not-allowed");
          nextBtn.classList.add("bg-gray-500");
        }
      } else {
        // Si ya no hay más elementos por mostrar, ocultar el modal
        document.querySelector(".next-btn").style.opacity = "0.5";
        document.querySelector(".next-btn").disabled = true;
      }
    }
    function typePopUp(item) {
      switch (item.type) {
        case "Video Youtube":
          return `<iframe src="${item.url}" allowscriptaccess="always" class="w-full h-96"></iframe>`;

        case "Video Facebook":
          return `<iframe src="https://www.facebook.com/plugins/video.php?height=470&href=https%3A%2F%2Fwww.facebook.com%2Fupsoclcracks%2Fvideos%2F'${item.url}'%2F&show_text=false" style="border:none;overflow:hidden" class="w-full h-96" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" allowFullScreen="true"></iframe>`;

        default:
          return `<img
          src="${
            item?.src
              ? item.src
              : "/SiteAssets/V3/Componentes/PopupHomeTailwind/assets/img/dafaultPopUp.png"
          }"
          class="w-full h-[80%] object-cover rounded-lg border"
          alt="Imágen PopUp"
        />`;
      }
    }
    function nuevaPestana(item) {
      //si hay un url
      if (item.url) {
        // si el usuario quiereque se abra el enlace en una nueva pestaña
        if (item.NuevaPestana) {
          return ` <a
            href="${item.url}"
            class="bg-mainColor transition-all duration-500 px-3 py-1 rounded-lg text-white font-semibold inline-block hover:bg-secondaryColor text-sm w-32 text-center" target="_blank"
            >Ver más</a
          >`;
        } else {
          return ` <a
            href="${item.url}"
            class="bg-mainColor transition-all duration-500 px-3 py-1 rounded-lg text-white font-semibold inline-block hover:bg-secondaryColor text-sm w-32 text-center"
            >Ver más</a
          >`;
        }
      }
      return "";
    }
    function obtainSize(size) {
      switch (size) {
        case "Normal":
          return "lg:w-96";
        case "Grande":
          return "lg:w-[800px]";
        default:
          return "lg:w-96";
      }
    }
  }

  function formatearFecha(fechaSharePoint) {
    // Convertir la fecha de SharePoint a un objeto de fecha de JavaScript
    var fecha = new Date(fechaSharePoint);

    // Array de nombres de meses en español
    var nombresMeses = [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ];

    // Obtener el nombre del mes en español
    var nombreMes = nombresMeses[fecha.getMonth()];

    // Obtener el día y el año
    var dia = fecha.getDate();
    var año = fecha.getFullYear();

    // Construir la fecha formateada
    var fechaFormateada = nombreMes + " " + dia + ", " + año;

    return fechaFormateada;
  }
})();
