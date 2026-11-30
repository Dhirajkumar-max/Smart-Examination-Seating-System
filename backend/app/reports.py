from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, KeepTogether, PageBreak
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.lib.units import mm
import io
import math


# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_student_group(student):
    return (
        f"{getattr(student, 'department', '')} | "
        f"{getattr(student, 'program', '')} | "
        f"Sem {getattr(student, 'semester', '')} | "
        f"Sec {getattr(student, 'section', '')}"
    )


def get_student_short_group(student):
    department = str(getattr(student, "department", "") or "")
    semester = str(getattr(student, "semester", "") or "")
    section = str(getattr(student, "section", "") or "")
    return f"{department}-{semester}{section}"


def get_bench_students(bench_data):
    """Return allocated students in the exact seat order supplied by allocation data."""
    students = []

    for seat_info in bench_data.get("seats", []):
        student = seat_info.get("student")
        if student:
            students.append({
                "student": student,
                "seat": seat_info.get("seat")
            })

    return students


def get_bench_group_summary(bench_students):
    groups = []

    for item in bench_students:
        group = get_student_short_group(item["student"])
        if group and group not in groups:
            groups.append(group)

    return " / ".join(groups) if groups else "EMPTY"


def get_occupied_count(bench_data):
    return len(get_bench_students(bench_data))


def get_physical_seat_count(bench_data):
    """
    Number of physical seat slots available on this bench.
    This does not change allocation logic.
    """
    seats = bench_data.get("seats", [])
    if seats:
        return len(seats)

    bench = bench_data.get("bench")
    count = getattr(bench, "seats_count", 0)
    try:
        return max(0, int(count))
    except (TypeError, ValueError):
        return 0


def get_exam_display_name(exam):
    """
    Uses exam.exam_name when the field exists.
    Otherwise keeps the existing project data unchanged.
    """
    exam_name = getattr(exam, "exam_name", None)
    if exam_name:
        return str(exam_name)

    return "EXAMINATION"


def get_class_summary(benches_map):
    """Collect class/group labels actually present in the room."""
    groups = []

    for bench_data in benches_map:
        for item in get_bench_students(bench_data):
            group = get_student_short_group(item["student"])
            if group and group not in groups:
                groups.append(group)

    return " / ".join(groups) if groups else "—"


# ============================================================
# PAGE NUMBER CANVAS
# ============================================================

from reportlab.pdfgen import canvas


class NumberedCanvas(canvas.Canvas):
    """
    Stores page states so the final footer can show Page X of Y.
    """

    def __init__(self, *args, **kwargs):
        canvas.Canvas.__init__(self, *args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        total_pages = len(self._saved_page_states)

        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(total_pages)
            canvas.Canvas.showPage(self)

        canvas.Canvas.save(self)

    def draw_page_number(self, total_pages):
        width, height = A4

        self.setFont("Times-Roman", 8)
        self.setFillColor(colors.black)

        self.drawRightString(
            width - 12 * mm,
            7 * mm,
            f"Page {self._pageNumber} of {total_pages}"
        )


# ============================================================
# BENCH CELL
# ============================================================

def build_bench_cell(bench_data, styles):
    """
    Creates one physical bench block.

    The number/order of students is taken directly from benches_map.
    No student is reordered by the PDF generator.
    """

    bench = bench_data["bench"]
    bench_students = get_bench_students(bench_data)

    physical_slots = get_physical_seat_count(bench_data)
    if physical_slots <= 0:
        physical_slots = max(1, len(bench_students))

    # Never hide an allocated student if bad/incomplete physical data arrives.
    physical_slots = max(physical_slots, len(bench_students))

    group_summary = get_bench_group_summary(bench_students)

    bench_title = Paragraph(
        f"<b>BENCH {bench.bench_number}</b>",
        styles["BenchTitle"]
    )

    group_title = Paragraph(
        group_summary,
        styles["GroupTitle"]
    )

    # --------------------------------------------------------
    # Top line: bench number + class/group
    # --------------------------------------------------------

    title_table = Table(
        [[bench_title, group_title]],
        colWidths=[28 * mm, None]
    )

    title_table.setStyle(
        TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.55, colors.black),
            ("INNERGRID", (0, 0), (-1, -1), 0.35, colors.black),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (0, 0), (0, 0), "LEFT"),
            ("ALIGN", (1, 0), (1, 0), "CENTER"),
            ("LEFTPADDING", (0, 0), (-1, -1), 2),
            ("RIGHTPADDING", (0, 0), (-1, -1), 2),
            ("TOPPADDING", (0, 0), (-1, -1), 2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ])
    )

    # --------------------------------------------------------
    # Physical seats
    # --------------------------------------------------------

    seat_headers = []
    seat_cells = []

    students_by_position = {}

    for item in bench_students:
        seat = item["seat"]
        position = getattr(seat, "seat_position", None)

        try:
            position = int(position)
        except (TypeError, ValueError):
            position = len(students_by_position) + 1

        students_by_position[position] = item

    for position in range(1, physical_slots + 1):
        seat_headers.append(
            Paragraph(f"<b>S{position}</b>", styles["SeatHeader"])
        )

        item = students_by_position.get(position)

        if item:
            student = item["student"]

            enrollment = str(
                getattr(student, "enrollment_no", "") or ""
            )
            roll = str(
                getattr(student, "roll_no", "") or ""
            )
            name = str(
                getattr(student, "name", "") or ""
            )

            seat_cells.append(
                Paragraph(
                    f"{enrollment}<br/>"
                    f"<font size='5.8'>{roll}</font><br/>"
                    f"<font size='5.8'>{name}</font>",
                    styles["StudentCell"]
                )
            )
        else:
            seat_cells.append(
                Paragraph(
                    "EMPTY",
                    styles["EmptyCell"]
                )
            )

    seat_table = Table(
        [seat_headers, seat_cells],
        colWidths=[
            (84 * mm) / max(1, physical_slots)
        ] * physical_slots
    )

    seat_table.setStyle(
        TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.55, colors.black),
            ("INNERGRID", (0, 0), (-1, -1), 0.35, colors.black),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 2.2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2.2),
            ("LEFTPADDING", (0, 0), (-1, -1), 1.5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 1.5),
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F0F0F0")),
        ])
    )

    return Table(
        [[title_table], [seat_table]],
        colWidths=[84 * mm]
    )


# ============================================================
# COLUMN BLOCK
# ============================================================

def build_column_block(column_name, bench_list, styles):
    """
    One vertical physical column.

    Example:
        COLUMN A
        Bench 1
        Bench 2
        ...
        Bench 10
    """

    header = Table(
        [[
            Paragraph(
                f"<b>{column_name}</b>",
                styles["ColumnHeader"]
            )
        ]],
        colWidths=[84 * mm]
    )

    header.setStyle(
        TableStyle([
            ("BOX", (0, 0), (-1, -1), 0.8, colors.black),
            ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#E8E8E8")),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 3),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
        ])
    )

    flowables = [header, Spacer(1, 2)]

    for bench_data in bench_list:
        flowables.append(
            build_bench_cell(bench_data, styles)
        )
        flowables.append(Spacer(1, 2))

    return flowables


# ============================================================
# FOOTER
# ============================================================

def draw_exam_footer(canvas_obj, doc):
    """
    Footer used on every generated page.
    """

    width, height = A4

    canvas_obj.saveState()

    canvas_obj.setFont("Times-Bold", 7.5)
    canvas_obj.drawCentredString(
        width / 2,
        12 * mm,
        "MOBILE PHONES ARE STRICTLY PROHIBITED IN EXAMINATION HALL."
    )

    canvas_obj.setFont("Times-Bold", 7.5)
    canvas_obj.drawRightString(
        width - 12 * mm,
        20 * mm,
        "SIGNATURE OF INVIGILATOR: ____________________"
    )

    canvas_obj.restoreState()


# ============================================================
# SEATING PLAN PDF
# ============================================================

def generate_seating_plan_pdf(exam, room, benches_map):
    """
    Generates the official-style seating arrangement.

    IMPORTANT:
    - A4 portrait.
    - Two vertical seating columns.
    - COLUMN A = first half of physical benches.
    - COLUMN B = second half of physical benches.
    - Existing allocation order is preserved.
    - PDF generation does NOT modify allocation logic.
    """

    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=12 * mm,
        leftMargin=12 * mm,
        topMargin=10 * mm,
        bottomMargin=24 * mm,
        title=f"Seating Arrangement - Room {room.room_number}",
        author="Smart Examination Seating System"
    )

    styles = getSampleStyleSheet()

    styles.add(
        ParagraphStyle(
            name="ExamName",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=9,
            leading=11,
            alignment=TA_CENTER,
            spaceAfter=3
        )
    )

    styles.add(
        ParagraphStyle(
            name="RoomTitle",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=13,
            leading=15,
            alignment=TA_CENTER,
            spaceAfter=4
        )
    )

    styles.add(
        ParagraphStyle(
            name="SubjectTitle",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=9,
            leading=11,
            alignment=TA_CENTER,
            spaceAfter=4
        )
    )

    styles.add(
        ParagraphStyle(
            name="DateText",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=7.5,
            leading=9,
            alignment=TA_LEFT
        )
    )

    styles.add(
        ParagraphStyle(
            name="TimeText",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=7.5,
            leading=9,
            alignment=TA_RIGHT
        )
    )

    styles.add(
        ParagraphStyle(
            name="ColumnHeader",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=8.5,
            leading=10,
            alignment=TA_CENTER
        )
    )

    styles.add(
        ParagraphStyle(
            name="BenchTitle",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=6.2,
            leading=7,
            alignment=TA_LEFT
        )
    )

    styles.add(
        ParagraphStyle(
            name="GroupTitle",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=5.8,
            leading=6.5,
            alignment=TA_CENTER
        )
    )

    styles.add(
        ParagraphStyle(
            name="SeatHeader",
            parent=styles["Normal"],
            fontName="Times-Bold",
            fontSize=5.8,
            leading=6.5,
            alignment=TA_CENTER
        )
    )

    styles.add(
        ParagraphStyle(
            name="StudentCell",
            parent=styles["Normal"],
            fontName="Times-Roman",
            fontSize=6.0,
            leading=7,
            alignment=TA_CENTER
        )
    )

    styles.add(
        ParagraphStyle(
            name="EmptyCell",
            parent=styles["Normal"],
            fontName="Times-Italic",
            fontSize=5.5,
            leading=6,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#555555")
        )
    )

    elements = []

    # --------------------------------------------------------
    # HEADER
    # --------------------------------------------------------

    elements.append(
        Paragraph(
            get_exam_display_name(exam),
            styles["ExamName"]
        )
    )

    elements.append(
        Paragraph(
            f"SEATING ARRANGEMENT FOR ROOM NO. "
            f"{room.room_number}",
            styles["RoomTitle"]
        )
    )

    class_summary = get_class_summary(benches_map)

    elements.append(
        Paragraph(
            f"{exam.subject_code} ({exam.subject_name})"
            f" [{class_summary}]",
            styles["SubjectTitle"]
        )
    )

    elements.append(Spacer(1, 3))

    date_time_table = Table(
        [[
            Paragraph(
                f"DATED: {exam.exam_date}",
                styles["DateText"]
            ),
            Paragraph(
                f"TIME: {exam.start_time} - {exam.end_time}",
                styles["TimeText"]
            )
        ]],
        colWidths=[89 * mm, 89 * mm]
    )

    date_time_table.setStyle(
        TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (0, 0), (0, 0), "LEFT"),
            ("ALIGN", (1, 0), (1, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 1),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1),
        ])
    )

    elements.append(date_time_table)
    elements.append(Spacer(1, 5))

    # --------------------------------------------------------
    # PHYSICAL BENCH ORDER
    # --------------------------------------------------------
    #
    # IMPORTANT:
    # Do not reorder students.
    # Only flatten the already supplied physical bench order.
    #
    # If benches_map is supplied as row/bench order:
    # R1-B1, R1-B2, ... R2-B1, R2-B2, ...
    # that order is preserved here.
    # --------------------------------------------------------

    ordered_benches = list(benches_map)

    # Sort ONLY by physical location, never by student data.
    ordered_benches.sort(
        key=lambda item: (
            getattr(item["bench"], "row_number", 0),
            getattr(item["bench"], "bench_number", 0)
        )
    )

    # --------------------------------------------------------
    # SPLIT INTO TWO VERTICAL COLUMNS
    # --------------------------------------------------------

    total_benches = len(ordered_benches)

    # For 20 benches:
    # A = 1-10
    # B = 11-20
    split_index = math.ceil(total_benches / 2)

    column_a = ordered_benches[:split_index]
    column_b = ordered_benches[split_index:]

    # --------------------------------------------------------
    # COLUMN A + COLUMN B
    # --------------------------------------------------------
    
    # --------------------------------------------------------
    # COLUMN A + COLUMN B — SIDE-BY-SIDE LAYOUT
    # --------------------------------------------------------

    total_benches = len(ordered_benches)
    split_index = math.ceil(total_benches / 2)

    column_a = ordered_benches[:split_index]
    column_b = ordered_benches[split_index:]

    # Each row contains one bench from A and one from B.
    # This keeps both columns side by side and allows
    # the table to continue onto the next page.
    seating_data = [[
        Paragraph("<b>COLUMN A</b>", styles["ColumnHeader"]),
        Paragraph("<b>COLUMN B</b>", styles["ColumnHeader"])
    ]]

    total_rows = max(len(column_a), len(column_b))

    for i in range(total_rows):
        bench_a = (
            build_bench_cell(column_a[i], styles)
            if i < len(column_a)
            else ""
        )

        bench_b = (
            build_bench_cell(column_b[i], styles)
            if i < len(column_b)
            else ""
        )

        seating_data.append([bench_a, bench_b])

    seating_table = Table(
        seating_data,
        colWidths=[88 * mm, 88 * mm],
        repeatRows=1,
        hAlign="CENTER"
    )

    seating_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ALIGN", (0, 0), (-1, 0), "CENTER"),
        ("BOX", (0, 0), (-1, 0), 0.8, colors.black),
        ("INNERGRID", (0, 0), (-1, 0), 0.8, colors.black),
        ("BACKGROUND", (0, 0), (-1, 0),
         colors.HexColor("#E8E8E8")),
        ("LEFTPADDING", (0, 0), (-1, -1), 2),
        ("RIGHTPADDING", (0, 0), (-1, -1), 2),
        ("TOPPADDING", (0, 0), (-1, -1), 2),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
    ]))

    elements.append(seating_table)

    
    doc.build(
        elements,
        onFirstPage=draw_exam_footer,
        onLaterPages=draw_exam_footer,
        canvasmaker=NumberedCanvas
    )

    buffer.seek(0)
    return buffer


# ============================================================
# ATTENDANCE PDF
# ============================================================

def generate_attendance_pdf(exam, room, benches_map):
    """
    Generates room-wise attendance sheet.
    Allocation order is preserved.
    """

    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15,
        leftMargin=15,
        topMargin=20,
        bottomMargin=20
    )

    elements = []
    styles = getSampleStyleSheet()

    title = Paragraph(
        f"ATTENDANCE SHEET - "
        f"{exam.subject_name} ({exam.subject_code})",
        styles["Title"]
    )
    elements.append(title)

    subtitle = Paragraph(
        f"Date: {exam.exam_date} | "
        f"Shift: {exam.shift} | "
        f"Room: {room.building} {room.room_number}",
        styles["Normal"]
    )
    elements.append(subtitle)
    elements.append(Spacer(1, 15))

    data = [[
        "S.No.",
        "Enrollment No",
        "Roll No",
        "Student Name",
        "Seat",
        "Signature"
    ]]

    serial_number = 1

    for bench_data in benches_map:
        bench = bench_data["bench"]

        for seat_info in bench_data["seats"]:
            seat = seat_info["seat"]
            student = seat_info.get("student")

            if not student:
                continue

            data.append([
                serial_number,
                student.enrollment_no,
                student.roll_no,
                student.name,
                (
                    f"R{bench.row_number} "
                    f"B{bench.bench_number} "
                    f"P{seat.seat_position}"
                ),
                ""
            ])

            serial_number += 1

    table = Table(
        data,
        colWidths=[35, 90, 70, 150, 90, 100],
        repeatRows=1
    )

    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E8E8E8")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.black),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("FONTNAME", (0, 0), (-1, 0), "Times-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ("GRID", (0, 0), (-1, -1), 0.7, colors.black),
        ])
    )

    elements.append(table)
    elements.append(Spacer(1, 20))

    elements.append(
        Paragraph(
            "Signature of Invigilator: ______________________________",
            styles["Normal"]
        )
    )

    doc.build(elements)

    buffer.seek(0)
    return buffer
