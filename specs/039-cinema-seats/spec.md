# Feature Specification: Cinemas and Good Seats

**Feature Branch**: `039-cinema-seats`

**Created**: 2026-12-31

**Status**: Draft

**Input**: User description: "lâu lâu ví dụ coi CGV tao cũng cần lưu là ý là coi phim rạp á, tao cũng cần lưu là vị trí ngồi nào là đẹp chẳng hạn. Ví dụ như ngồi xấu thì lần sau nhích lên hoặc là xích xuống, bla bla bla gần xa đó. Hoặc là rạp nhỏ, rạp lớn, rạp này xấu hay là cái gì đó."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Know which seats to book (Priority: P1)

After a film a partner taps the row, the seat numbers and how it was. Before the next one, either partner opens the cinema and reads what to book.

**Independent Test**: Note G7 and G8 as good on one phone; the other phone says to book G7, G8 again.

**Acceptance Scenarios**:

1. **Given** a cinema, **When** a partner notes a good seat, **Then** the list and the cinema's page say to take it again.
2. **Given** only a seat that was too close in row D, **When** the page is read, **Then** it says to sit farther from the screen than row D.
3. **Given** row D was too close and row K too far, **Then** it says between row D and row K.
4. **Given** seats in rooms 3 and 5, **Then** each room has its own line.
5. **Given** a noted seat, **When** it is removed, **Then** "Hoàn tác" brings it back.

### User Story 2 - Keep the cinemas and what they are like (Priority: P2)

A partner saves a cinema by tapping its chain or pasting its Maps link, and taps what it is like: big, small, nice, ugly and so on.

**Acceptance Scenarios**:

1. **Given** the form, **When** "Rạp nhỏ" is tapped after "Rạp lớn", **Then** only "Rạp nhỏ" stays.
2. **Given** a pasted Google Maps link, **Then** the name and the area are filled in.
3. **Given** a form left without saving, **When** it is opened again, **Then** what was entered is still there.

### Edge Cases

- One partner likes a seat, the other does not: it is not offered as good.
- A partner changes their mind about a seat: their newest opinion counts.
- Opinions that contradict each other about the distance: the newest decides.
- The seat number, the room and its size can be left out; the row and the feeling cannot.

## Requirements *(mandatory)*

- **FR-001**: Each noted seat MUST record which partner gave it.
- **FR-002**: Noting a seat MUST be possible without the keyboard.
- **FR-003**: The advice MUST be given per room, and name good seats when there are any.
- **FR-004**: A cinema MUST NOT appear in the food list, the picker, the weekly suggestion, "Gần đây" or the map.
- **FR-005**: Removing a cinema or a seat MUST be undoable.

## Success Criteria *(mandatory)*

- **SC-001**: A seat is noted with three taps and a save.
- **SC-002**: The seats to book are readable from the list, without opening a cinema.

## Assumptions

- Rows are lettered from the screen, A in front. This only matters when several rows were too close or too far.
- Off to the side always means the middle is better, so left and right are not told apart.
- Cinemas need a connection; they are not in the offline copy.
