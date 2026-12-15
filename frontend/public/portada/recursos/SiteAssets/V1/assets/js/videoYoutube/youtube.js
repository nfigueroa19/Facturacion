// Funcion auxiliar para obtener el playlistId de subidas
function fetchYouTubeUploadsPlaylistId(channelId, apiKey, callback) {
  let apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}&key=${apiKey}`;
  console.log("Solicitando playlistId de subidas desde:", apiUrl);

  $.get(apiUrl, function (data) {
    console.log("Datos del canal recibidos:", data);
    if (data.items.length > 0) {
      let uploadsPlaylistId =
        data.items[0].contentDetails.relatedPlaylists.uploads;
      console.log("Playlist ID de subidas encontrado:", uploadsPlaylistId);
      callback(uploadsPlaylistId);
    } else {
      console.error("No se encontro el canal.");
    }
  }).fail(function (jqXHR, textStatus, errorThrown) {
    console.error(
      "Error al realizar la solicitud a la API:",
      textStatus,
      errorThrown
    );
  });
}

// Funcion auxiliar para obtener los detalles del canal
function fetchYouTubeChannelDetails(channelId, apiKey, callback) {
  let apiUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${channelId}&key=${apiKey}`;
  console.log("Solicitando detalles del canal desde:", apiUrl);

  $.get(apiUrl, function (data) {
    console.log("Detalles del canal recibidos:", data);
    if (data.items.length > 0) {
      let channelDetails = data.items[0].statistics;
      console.log("Detalles del canal encontrados:", channelDetails);
      callback(channelDetails);
    } else {
      console.error("No se encontraron los detalles del canal.");
    }
  }).fail(function (jqXHR, textStatus, errorThrown) {
    console.error(
      "Error al realizar la solicitud a la API:",
      textStatus,
      errorThrown
    );
  });
}

/**
 * @funcion app run fetchYoutuneVideos
 *
 *  */
function fetchYouTubeVideos() {
  let channelId = "UCv6xF3h6rEcze7PQ2sC0GIg"; // Asegerate de que no haya un espacio al inicio
  let apiKey = "AIzaSyDPRVo6nitsjElzeEb6_3g2OuEHM8lmUsA"; // Reemplaza con tu clave de API de YouTube

  fetchYouTubeUploadsPlaylistId(channelId, apiKey, function (playlistId) {
    let apiUrl = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=1&playlistId=${playlistId}&key=${apiKey}`;
    console.log("Solicitando videos desde:", apiUrl);

    $.get(apiUrl, function (data) {
      console.log("Datos recibidos de la API:", data);
      let strHTML = "";
      if (data.items.length > 0) {
        let video = data.items[0];
        const { description, title } = video.snippet;
        const { videoId } = video.snippet.resourceId;
        fetchYouTubeChannelDetails(
          channelId,
          apiKey,
          function (channelDetails) {
            const { subscriberCount } = channelDetails;
            strHTML += `
          <figure class="border-t-8 border-t-xl col-span-4 border-primaryColor h-auto w-full">
            <lite-youtube videoid="${videoId}" class="w-full h-[400px]">
            </lite-youtube>
          </figure>
          <div class="text__description px-[20px] col-span-3 py-2 ">
            <h3 class="w-fit font-extrabold my-2 text-[30px] text-[#128b37] ">${title}</h3>
            <span class="font-bold w-fit text-[15px]">${subscriberCount} suscriptores</span>
            <p class="paragraph my-2 line-clamp-6">${description}</p>
          </div>`;

            $("#contentVideos").html(strHTML);
            console.log("HTML actualizado con los videos.");
          }
        );
      } else {
        strHTML = "<p>No se encontraron videos.</p>";
        $("#contentVideos").html(strHTML);
      }
    }).fail(function (jqXHR, textStatus, errorThrown) {
      console.error(
        "Error al realizar la solicitud a la API:",
        textStatus,
        errorThrown
      );
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  fetchYouTubeVideos();
});
