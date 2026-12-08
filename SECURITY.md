# Bezpieczeństwo aplikacji QuizMaster

Dokument przedstawia analizę obszarów zagrożeń oraz wykaz zabezpieczeń wdrożonych i zweryfikowanych w projekcie **QuizMaster** (opartym o Next.js, Prisma ORM, NextAuth.js oraz WebSockety).

---

## 1. Analiza obszarów zagrożeń

*(Uzupełnij nazwy obszarów zgodnie z punktem 2 instrukcji zadania i zostaw odpowiednie uzasadnienia)*

* **Uwierzytelnianie i zarządzanie sesją:** Wdrożono obsługę sesji użytkowników przy użyciu biblioteki **NextAuth.js** (`auth.ts`, `app/api/auth/[...nextauth]/route.ts`) oraz weryfikację aktualnie zalogowanego użytkownika po stronie serwera (`lib/current-user.ts`).
* **Kontrola dostępu i autoryzacja:** Zabezpieczono endpointy API (`app/api/v1/[...path]/route.ts`) oraz komunikację w czasie rzeczywistym (WebSockety w `server.ts`), weryfikując uprawnienia użytkownika przed wykonaniem operacji na zasobach.
* **Walidacja danych wejściowych:** Wdrożono walidację danych przesyłanych przez użytkowników (`lib/validation.ts`), chroniąc aplikację przed nieprawidłowymi typami, pustymi polami oraz przekroczeniem dopuszczalnych długości tekstu.
* **Ochrona przed wstrzykiwaniem kodu (SQL Injection / XSS):** Aplikacja wykorzystuje **Prisma ORM** (`lib/db.ts`, `prisma/schema.prisma`), co eliminuje podatność na SQL Injection poprzez stosowanie zapytań parametryzowanych. Renderowanie komponentów w React domyślnie zabezpiecza przed atakami XSS.
* **Ochrona przed nadużyciami (Rate Limiting) i CSRF/CORS:** Zaimplementowano mechanizm ograniczania liczby żądań (`prisma/migrations/202611060002_rate_limit/migration.sql`) oraz weryfikację nagłówka `Origin` i biletów sesyjnych dla połączeń WebSocket (`lib/socket-origin.ts`, `lib/socket-ticket.ts`).
* **Obszary niedotyczące projektu (przykład):** *Jeśli punkt 2 zawiera obszar, którego nie ma w aplikacji (np. obsługa płatności online lub przesyłanie plików binarnych na serwer), wpisz tutaj krótkie uzasadnienie: „Aplikacja nie przetwarza płatności / nie obsługuje uploadu plików przez użytkowników, dlatego ten obszar nie ma zastosowania”.*

---

## 2. Wykaz wdrożonych zabezpieczeń

| Zagrożenie | Zabezpieczenie | Sposób weryfikacji | Status |
| :--- | :--- | :--- | :--- |
| **SQL Injection** | Zastosowanie **Prisma ORM** (zapytania parametryzowane) w `lib/db.ts` oraz `prisma/schema.prisma` | Próba wprowadzenia znaków specjalnych SQL (`' OR '1'='1`, `; DROP TABLE`) w polach wyszukiwania i formularzach | Wdrożono |
| **Nieautoryzowany dostęp (Broken Access Control)** | Weryfikacja sesji użytkownika za pomocą **NextAuth.js** (`auth.ts`, `lib/current-user.ts`) i kontrola uprawnień w `app/api/v1/[...path]/route.ts` | Próba wywołania chronionych endpointów API oraz modyfikacji/usunięcia cudzego quizu bez zalogowania lub z innego konta | Wdrożono |
| **Niepoprawne dane wejściowe** | Walidacja schematów i danych wejściowych w module `lib/validation.ts` | Testy jednostkowe (`tests/validation.test.ts`) oraz próba wysłania pustych formularzy, ujemnych wartości i zbyt długich ciągów znaków | Wdrożono |
| **Ataki Brute-Force / Spam żądań (DoS)** | Mechanizm **Rate Limiting** zapisywany w bazie danych (migracja `202611060002_rate_limit`) oraz `lib/security.ts` | Wysłanie serii wielu żądań w krótkim odstępie czasu i sprawdzenie blokady (kod odpowiedzi HTTP 429) | Wdrożono |
| **CSRF / Nieautoryzowane połączenia WebSocket** | Weryfikacja pochodzenia żądań (`Origin`) i jednorazowych biletów dostępu (`lib/socket-origin.ts`, `lib/socket-ticket.ts`, `server.ts`) | Testy automatyczne (`tests/api-origin.test.ts`, `tests/socket-origin.test.ts`) oraz próba nawiązania połączenia WebSocket z obcej domeny | Wdrożono |
| **Cross-Site Scripting (XSS)** | Automatyczne escapowanie danych w widokach React/Next.js oraz sanityzacja danych wejściowych | Próba utworzenia quizu lub dołączenia do gry z nickiem zawierającym kod `<script>alert('XSS')</script>` | Wdrożono |
| **Wyciek danych wrażliwych / kluczy API** | Przechowywanie sekretów w zmiennych środowiskowych (`.env` wykluczony w `.gitignore`, szablon w `.env.example`) oraz nagłówki bezpieczeństwa w `next.config.ts` | Weryfikacja repozytorium Git pod kątem braku plików `.env` oraz inspekcja nagłówków odpowiedzi HTTP | Wdrożono |

---

## 3. Weryfikacja automatyczna

W projekcie uruchomiono zestaw testów jednostkowych i integracyjnych potwierdzających działanie mechanizmów bezpieczeństwa:
* `tests/validation.test.ts` — weryfikacja poprawności odrzucania błędnych danych wejściowych.
* `tests/api-origin.test.ts` — weryfikacja sprawdzania nagłówka `Origin` dla zapytań do API.
* `tests/socket-origin.test.ts` — weryfikacja ochrony połączeń WebSocket przed nieautoryzowanymi źródłami.
