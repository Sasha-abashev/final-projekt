import "./reset.css";
import "./styles.css";

// 2. ИМПОРТ РЕСУРСОВ
import defaultEventImage from "./img/background.png";

// 3. КОНСТАНТЫ И ЭЛЕМЕНТЫ DOM
const eventsContainer = document.getElementById("events-container");
const loadingMessage = document.getElementById("loading-message");

// Элементы для фильтрации
const searchInput = document.getElementById("search-input");
const citySelect = document.getElementById("city-select");
const searchButton = document.getElementById("search-button");

// Элементы для пагинации (НОВЫЙ КОНТЕЙНЕР)
const paginationNumbersContainer =
  document.getElementById("pagination-numbers");
const paginationControls = document.querySelector(".pagination-controls");

// =================================================================
// !!! ВАШ КЛЮЧ TICKETMASTER API !!!
// =================================================================
const TICKETMASTER_API_KEY = "AGWqj3AlZQTMnEhrQPKa6ve86YmSWlBp";

// Переменные для управления пагинацией
let currentPage = 0; // Начинаем с 0, как требует Ticketmaster API
let totalPages = 0; // Для хранения общего количества страниц
const PAGE_RANGE = 2; // Количество страниц, отображаемых до и после текущей

/**
 * Создает HTML-разметку для одной карточки мероприятия.
 * ... (функция createEventCard остается без изменений)
 */
function createEventCard(event) {
  // ... (код функции)
  const title = event.name || "Неизвестное событие";
  const date = event.dates.start.localDate || "Дата не указана";
  const time = event.dates.start.localTime
    ? event.dates.start.localTime.substring(0, 5)
    : "";
  const venue = event._embedded?.venues?.[0]?.name || "Место не указано";

  const imageUrl = event.images?.[0]?.url || defaultEventImage;
  const link = event.url || "#";

  return `
      <div class="event-card">
        <img src="${imageUrl}" alt="Изображение для ${title}" class="event-card__image" 
            onerror="this.onerror=null;this.src='${defaultEventImage}';">
        <div class="event-card__content">
          <h2 class="event-card__title">${title}</h2>
          <p class="event-card__details">
            <strong>📅 Дата:</strong> ${date} ${time}<br>
            <strong>📍 Место:</strong> ${venue}
          </p>
          <a href="${link}" target="_blank">
              <button class="event-card__button">Билеты и Подробнее</button>
          </a>
        </div>
      </div>
    `;
}

/**
 * Обработчик клика по номеру страницы.
 * @param {number} pageIndex - Индекс страницы (начиная с 0).
 */
function handlePageClick(pageIndex) {
  if (pageIndex !== currentPage && pageIndex >= 0 && pageIndex < totalPages) {
    currentPage = pageIndex;
    loadEvents();
    window.scrollTo(0, 0); // Прокрутка страницы вверх
  }
}

/**
 * Рендерит умные номера страниц, как на скриншоте (1, 2, ..., 29).
 */
function renderPaginationNumbers() {
  paginationNumbersContainer.innerHTML = "";

  if (totalPages <= 1) {
    paginationControls.style.display = "none";
    return;
  }

  paginationControls.style.display = "flex";

  // Функция для создания кнопки страницы
  const createButton = (page, text, isCurrent = false) => {
    const button = document.createElement("button");
    button.textContent = text || page + 1; // Текст: номер страницы или '...'
    button.className = "pagination-button";

    if (text === "...") {
      button.disabled = true; // Многоточие неактивно
    } else {
      // Устанавливаем data-атрибут для индекса страницы (0, 1, 2...)
      button.dataset.pageIndex = page;
      button.addEventListener("click", () => handlePageClick(page));
    }

    if (isCurrent) {
      button.classList.add("active"); // Выделение текущей страницы
    }
    return button;
  };

  const elements = [];

  // 1. Всегда отображаем первую страницу
  elements.push(createButton(0, 1, currentPage === 0));

  let start = Math.max(1, currentPage - PAGE_RANGE);
  let end = Math.min(totalPages - 2, currentPage + PAGE_RANGE);

  // 2. Многоточие перед началом диапазона
  if (start > 1) {
    elements.push(createButton(-1, "..."));
  }

  // 3. Отображаем страницы в диапазоне вокруг текущей
  for (let i = start; i <= end; i++) {
    elements.push(createButton(i, i + 1, i === currentPage));
  }

  // 4. Многоточие перед последней страницей
  if (end < totalPages - 2) {
    elements.push(createButton(-1, "..."));
  }

  // 5. Всегда отображаем последнюю страницу (если она не 1-я)
  if (totalPages > 1 && totalPages - 1 !== 0) {
    elements.push(
      createButton(totalPages - 1, totalPages, currentPage === totalPages - 1)
    );
  }

  elements.forEach((el) => paginationNumbersContainer.appendChild(el));
}

/**
 * Загружает данные мероприятий из API на основе текущих фильтров и отображает их.
 */
async function loadEvents() {
  loadingMessage.textContent = "Загрузка мероприятий...";
  eventsContainer.innerHTML = "";

  // Скрываем пагинацию на время загрузки
  if (paginationControls) {
    paginationControls.style.display = "none";
  }

  // Получаем текущие значения фильтров
  const city = citySelect.value;
  const keyword = searchInput.value;
  const pageSize = 12;

  let API_URL = `/api/discovery/v2/events.json?apikey=${TICKETMASTER_API_KEY}&size=${pageSize}&page=${currentPage}&sort=date,asc&unit=miles&countryCode=US`;

  if (city) {
    API_URL += `&city=${encodeURIComponent(city)}`;
  }
  if (keyword) {
    API_URL += `&keyword=${encodeURIComponent(keyword)}`;
  }

  if (TICKETMASTER_API_KEY === "YOUR_TICKETMASTER_API_KEY") {
    loadingMessage.textContent =
      "Ошибка: Пожалуйста, замените 'YOUR_TICKETMASTER_API_KEY' на ваш реальный ключ Ticketmaster API.";
    return;
  }

  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error(
        `Ошибка HTTP: ${response.status}. Проверьте ключ API или параметры запроса.`
      );
    }

    const data = await response.json();

    // --- ОБРАБОТКА ПАГИНАЦИИ ---
    totalPages = data.page?.totalPages || 0;
    renderPaginationNumbers(); // Рендерим новую пагинацию!
    // --- КОНЕЦ ОБРАБОТКИ ПАГИНАЦИИ ---

    const events = data._embedded?.events;

    loadingMessage.style.display = "none";

    if (events && events.length > 0) {
      const cardsHtml = events.map(createEventCard).join("");
      eventsContainer.innerHTML = cardsHtml;
    } else {
      eventsContainer.innerHTML =
        '<p class="error-message">К сожалению, мероприятий по заданным параметрам не найдено.</p>';
    }
  } catch (error) {
    console.error("Ошибка при загрузке мероприятий:", error);
    loadingMessage.style.display = "block";
    loadingMessage.textContent = `Не удалось загрузить данные: ${error.message}. Убедитесь, что сервер Vite запущен и что ваш API-ключ действителен.`;
  }
}

// 4. ОБРАБОТЧИКИ СОБЫТИЙ

// При изменении фильтров сбрасываем страницу на первую
const handleSearchAndFilter = () => {
  currentPage = 0; // Сброс на первую страницу
  loadEvents();
};

searchButton.addEventListener("click", handleSearchAndFilter);
citySelect.addEventListener("change", handleSearchAndFilter);

// Запуск: Загрузка данных при полной загрузке DOM
document.addEventListener("DOMContentLoaded", loadEvents);
