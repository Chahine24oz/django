# CoffeDZ - Django Blog Application Specification

## 1. Project Overview

- **Project Name**: CoffeDZ
- **Type**: Web Application (Django)
- **Core Functionality**: A blog platform where users can register, login, and create posts
- **Target Users**: General users who want to share content

## 2. UI/UX Specification

### Layout Structure

- **Navbar**: Fixed top navigation with logo and auth buttons
- **Content Area**: Centered container (max-width: 800px)
- **Footer**: Simple footer with copyright

### Responsive Breakpoints
- Mobile: < 768px
- Desktop: >= 768px

### Visual Design

**Color Palette**:
- Primary: `#6F4E37` (Coffee brown)
- Secondary: `#C4A77D` (Cream/Latte)
- Background: `#FAF8F5` (Off-white)
- Text: `#2D2A26` (Dark brown)
- Accent: `#E8DCC4` (Light cream)
- Success: `#4A7C59` (Green)
- Error: `#A63D40` (Red)

**Typography**:
- Headings: 'Playfair Display', serif
- Body: 'Source Sans Pro', sans-serif
- Font sizes: h1: 2.5rem, h2: 2rem, body: 1rem

**Spacing**:
- Container padding: 2rem
- Card padding: 1.5rem
- Element margins: 1rem

**Visual Effects**:
- Card shadows: `0 4px 12px rgba(111, 78, 55, 0.1)`
- Hover transitions: 0.3s ease
- Button hover: slight lift with shadow

### Components

**Navbar**:
- Logo text "CoffeDZ"
- If logged out: Login, Register buttons
- If logged in: Username, Create Post, Logout buttons

**Post Card**:
- Title (h3)
- Content preview (truncated)
- Author and date
- Hover effect with slight lift

**Forms**:
- Clean input fields with borders
- Submit button with primary color
- Error messages in red

## 3. Functionality Specification

### Core Features

**User Registration**:
- Fields: username, email, password, password confirmation
- Validation: username uniqueness, email format, password match
- Auto-login after registration

**User Login**:
- Fields: username, password
- Remember me option
- Error handling for invalid credentials

**User Logout**:
- Redirect to home page

**Create Post**:
- Fields: title, content
- Author automatically set to current user
- Timestamp auto-generated

**Post List (Home)**:
- Display all posts ordered by creation date (newest first)
- Show title, content preview, author, date

**Post Detail**:
- Full post content display
- Author and date

### User Interactions
- Navbar buttons navigate between pages
- Form submissions with CSRF protection
- Flash messages for success/error feedback

### Data Handling
- SQLite database (default)
- User model: Django built-in
- Post model: custom with title, content, author (FK), created_at

## 4. Acceptance Criteria

- [ ] User can register with unique username and email
- [ ] User can login with valid credentials
- [ ] User can logout
- [ ] Logged-in user can create posts
- [ ] All posts are displayed on homepage
- [ ] Post detail page shows full content
- [ ] Navigation works correctly
- [ ] Flash messages display for actions
- [ ] Forms have proper validation
- [ ] Responsive design works on mobile/desktop