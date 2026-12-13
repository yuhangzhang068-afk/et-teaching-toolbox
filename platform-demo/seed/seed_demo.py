"""教学平台演示的种子数据（全部合成 + 原创短文）。

在 backend 容器里运行（先把素材和脚本拷进容器）：

    DC="docker --context colima-omicsflow compose -f platform-demo/docker-compose.yml"
    $DC exec -T -u root backend bash -lc "mkdir -p /tmp/demo-assets"
    for f in .cache/platform-demo/assets/*; do $DC cp "$f" "backend:/tmp/demo-assets/$(basename "$f")"; done
    $DC cp platform-demo/seed/seed_demo.py backend:/tmp/seed_demo.py
    $DC exec -T -u root backend bash -lc "chmod a+r /tmp/seed_demo.py"
    $DC exec -T -e DEMO_USER_PASSWORD=<演示口令> backend bash -lc \
        "cd /home/frappe/frappe-bench && ./env/bin/python /tmp/seed_demo.py"

（逐个文件 cp：目标目录已存在时，`docker compose cp <目录>` 会在里面再套一层目录；
`docker cp` 也不会自动创建目标目录，所以先 mkdir。）

可重复运行：课程、章节、课时、测验、作业、用户、报名、进度、提交都按自然键
（标题 / 邮箱 / 作业 + 学员）判断是否已存在，存在就跳过，**不删除任何数据**；
唯一的例外是课程讲师子表里非演示教师的行会被移除（见 ensure_course）。

素材（海报 PDF、演示视频）从环境变量 DEMO_ASSETS_DIR 指定的目录读取，默认 /tmp/demo-assets。
没有素材时仍然会建课程和作业，只是作业不附带文件、视频课时退回成文字说明。

所有人物、邮箱、成绩、评语都是合成的；邮箱统一用 RFC 2606 保留域 example.com
（Frappe v16 的 User.validate_email_domain 禁止除 Administrator 与 Guest 之外的用户使用 .invalid 域，
所以不能用计划里写的 example.invalid；官方示例数据用的也是 example.com）。
"""

import base64
import json
import os

import frappe
from frappe.utils import add_days, getdate, now

COURSE_TITLE = "ET 创新实验：引物验证与口腔菌群海报"
CATEGORY = "生物实验"
QUIZ_TITLE = "引物验证小测验（演示）"
ASSIGNMENT_TITLE = "上传你的海报 PDF（演示）"

TEACHER_EMAIL = "teacher.demo@example.com"
STUDENT_EMAILS = [
    "student01.demo@example.com",
    "student02.demo@example.com",
    "student03.demo@example.com",
    "student04.demo@example.com",
    "student05.demo@example.com",
    "student06.demo@example.com",
]
STUDENT_NAMES = [
    "演示学生01",
    "演示学生02",
    "演示学生03",
    "演示学生04",
    "演示学生05",
    "演示学生06",
]

# 本地演示时静态工具的地址（npm start，5500 端口）。
WEEK2_URL = "http://127.0.0.1:5500/index.html#week2"
WEEK4_URL = "http://127.0.0.1:5500/index.html#week4"

ASSETS_DIR = os.environ.get("DEMO_ASSETS_DIR", "/tmp/demo-assets")
POSTER_FILES = ["poster-group1.pdf", "poster-group2.pdf", "poster-group3.pdf"]
VIDEO_FILE = "demo-oral-microbiome.webm"
COVER_FILE = "course-cover.png"

# 讲义文章（原创短文）：正文段落、要点列表与提示各存一份，讲义 HTML 在下面拼出来。
ARTICLE_PRIMER_PARAGRAPHS = [
    "引物是一小段人工合成的 DNA 序列。PCR 扩增时，它像“起点标记”一样告诉聚合酶从哪里开始复制。",
    "引物特异性指的是：这对引物只与目标序列互补结合，不会与样本里其他序列结合。",
    "如果特异性差，PCR 产物里会出现非目标片段，电泳时表现为多余的条带；严重时目标条带反而变弱，结果无法解释。",
]
ARTICLE_PRIMER_BULLETS = [
    "数据库比对里有没有其他高分命中；",
    "扩增产物长度是否符合预期；",
    "阴性对照（NTC）里是否出现条带。",
]
ARTICLE_PRIMER_NOTE = "三者都通过，才算验证合格。本节的练习工具会带你走一遍这个流程。"

ARTICLE_MICROBIOME_PARAGRAPHS = [
    "人的口腔里住着数百种细菌，它们与宿主共同构成口腔微生态。健康状态下，菌群种类多、结构相对稳定；一旦失衡，某些菌过度增殖，就可能与龋病、牙周炎等疾病相关。",
    "研究口腔菌群常用的方法是 16S rRNA 测序：提取样本 DNA，用通用引物扩增 16S rRNA 的可变区，再根据序列差异判断有哪些细菌、各占多少比例。",
]
ARTICLE_MICROBIOME_BULLETS = [
    "菌群组成与疾病之间的关联不等于因果；",
    "样本量与混杂因素（饮食、吸烟、口腔卫生）都会影响结论；",
    "展示结果时要报告统计方法与 P 值，并说明结论的适用范围。",
]
ARTICLE_MICROBIOME_NOTE = "本课程的海报工具会把一组合成示例数据整理成海报。"

# 讲义文章的排版（Gemini 评审 平台-3）：小标题 + 列表 + 浅蓝左边框提示 + 文末直达工具的按钮。
# 整篇放在一个 markdown 块里：LMS 的 markdown 块按 rich 级别渲染，div / style / 列表 / 链接都保留
# （见 lms 前端 frontend/src/utils/markdownParser.js 与 directives/safeHtmlLevels.ts），
# 所以行宽与行高可以直接写在这一个包裹层上，不用给每个块各包一层。
ARTICLE_STYLE = "max-width:720px;line-height:1.75"
CALLOUT_STYLE = (
    "border-left:4px solid #bfdbfe;background:#eff6ff;padding:12px 16px;"
    "border-radius:8px;margin:16px 0"
)
BUTTON_STYLE = (
    "display:inline-block;background:#2563eb;color:#ffffff;padding:10px 18px;"
    "border-radius:8px;text-decoration:none;font-weight:700"
)


def subheading(text):
    return f"<h3>{text}</h3>"


def para(text):
    return f"<p>{text}</p>"


def bullets(items):
    return "<ul>" + "".join(f"<li>{item}</li>" for item in items) + "</ul>"


def callout(text):
    return f'<div style="{CALLOUT_STYLE}"><strong>提示：</strong>{text}</div>'


def tool_button(label, url):
    return f'<p style="margin-top:20px"><a href="{url}" style="{BUTTON_STYLE}">{label}</a></p>'


def article_html(parts):
    return f'<div style="{ARTICLE_STYLE}">{"".join(parts)}</div>'


ARTICLE_PRIMER_HTML = article_html(
    [
        para(ARTICLE_PRIMER_PARAGRAPHS[0]),
        subheading("为什么特异性重要"),
        para(ARTICLE_PRIMER_PARAGRAPHS[1]),
        para(ARTICLE_PRIMER_PARAGRAPHS[2]),
        subheading("判断引物是否特异的三个指标"),
        bullets(ARTICLE_PRIMER_BULLETS),
        callout(ARTICLE_PRIMER_NOTE),
        tool_button("打开引物验证工具", WEEK2_URL),
    ]
)

ARTICLE_MICROBIOME_HTML = article_html(
    [
        para(ARTICLE_MICROBIOME_PARAGRAPHS[0]),
        subheading("16S rRNA 测序怎么用"),
        para(ARTICLE_MICROBIOME_PARAGRAPHS[1]),
        subheading("关联不等于因果"),
        bullets(ARTICLE_MICROBIOME_BULLETS),
        callout(ARTICLE_MICROBIOME_NOTE),
        tool_button("打开海报工具", WEEK4_URL),
    ]
)

QUIZ_QUESTIONS = [
    {
        "question": "引物特异性的含义是什么？",
        "options": ["只与目标序列互补结合", "引物越长越好", "退火温度越高越好", "扩增产物越多越好"],
        "correct": 1,
    },
    {
        "question": "PCR 产物电泳时出现多条非预期条带，最可能的原因是什么？",
        "options": ["引物特异性差", "模板 DNA 纯度太高", "电泳缓冲液太新", "上样量太少"],
        "correct": 1,
    },
    {
        "question": "阴性对照（NTC）里出现条带，说明什么？",
        "options": ["体系存在污染或引物二聚体", "目标片段扩增成功", "电泳仪电压过高", "样本 DNA 降解"],
        "correct": 1,
    },
    {
        "question": "验证引物是否只命中目标区域，常用的做法是什么？",
        "options": ["与参考基因组数据库比对", "肉眼观察引物颜色", "只做一次 PCR", "把退火时间加倍"],
        "correct": 1,
    },
    {
        "question": "16S rRNA 测序主要用来做什么？",
        "options": ["鉴定细菌种类与相对丰度", "测定病毒滴度", "检测蛋白质表达量", "测量细胞大小"],
        "correct": 1,
    },
]

ASSIGNMENT_QUESTION = (
    "<p>请用本课程的海报工具生成你的海报，导出 PDF 后上传到本作业。</p>"
    "<p>评分看四点：标题是否写明指标；指标来源是否交代；胶图结果是否完整；结论与局限性是否写全。</p>"
)

# 前两份作业的批改结果：(状态, 评语)。第 3 份保持未批改，演示"待批改"的样子。
GRADING = [
    ("Pass", "<p>海报结构完整，指标来源与统计方法都写清楚了，局限性也提到了。继续保持。</p>"),
    ("Fail", "<p>缺少统计方法与 P 值，结论写得太满。请补充后重新提交。</p>"),
]


# ---------------------------------------------------------------- 小工具


def block(block_type, data):
    return {"id": frappe.generate_hash(length=10), "type": block_type, "data": data}


def paragraph(text):
    return block("paragraph", {"text": text})


def header(text, level=2):
    return block("header", {"text": text, "level": level})


def link_button(label, url):
    return paragraph(f'<a href="{url}" target="_blank" rel="noopener">{label}</a>')


def content(blocks):
    return json.dumps(
        {"time": 1772449622100, "blocks": blocks, "version": "2.29.0"}, ensure_ascii=False
    )


def get_or_create(doctype, filters, values):
    name = frappe.db.exists(doctype, filters)
    if name:
        return frappe.get_doc(doctype, name)
    doc = frappe.new_doc(doctype)
    doc.update(values)
    doc.insert(ignore_permissions=True)
    return doc


def append_once(doc, fieldname, key, row):
    doc.reload()
    if any(getattr(row_item, key) == row[key] for row_item in doc.get(fieldname) or []):
        return
    doc.append(fieldname, row)
    doc.save(ignore_permissions=True)


def upload_file(path, file_name, private=True):
    with open(path, "rb") as handle:
        encoded = base64.b64encode(handle.read()).decode()
    doc = frappe.get_doc(
        {
            "doctype": "File",
            "file_name": file_name,
            "content": encoded,
            # 不写 decode 的话，File.get_content() 会把 base64 字符串原样当成文件内容写盘，
            # 上传 PDF 时 pypdf 会在 base64 文本里找不到 %%EOF 而报错。
            "decode": True,
            "is_private": 1 if private else 0,
        }
    )
    doc.insert(ignore_permissions=True)
    return doc.file_url


# ---------------------------------------------------------------- 站点设置


def complete_setup_wizard():
    """完成首次登录的设置向导。

    不做这一步的话，管理员一登录就会被重定向到 Desk 的设置向导页。
    向导完成时 LMS 会自动调用 lms.demo.demo_data.create_demo_data 建官方示例课程与示例用户
    （英文，标题是 "A guide to Frappe Learning"），与本脚本建的中文课程并存。
    """
    if frappe.is_setup_complete():
        return False

    from frappe.desk.page.setup_wizard.setup_wizard import setup_complete

    setup_complete({"country": "China", "timezone": "Asia/Shanghai", "currency": "CNY"})
    return True


def set_simplified_chinese():
    """把站点默认语言与演示账号的界面语言设为简体中文。"""
    if not frappe.db.exists("Language", "zh"):
        frappe.get_doc(
            {"doctype": "Language", "language_code": "zh", "language_name": "简体中文"}
        ).insert(ignore_permissions=True)

    frappe.db.set_single_value("System Settings", "language", "zh")
    for user in ["Administrator", TEACHER_EMAIL, *STUDENT_EMAILS]:
        if frappe.db.exists("User", user):
            frappe.db.set_value("User", user, "language", "zh")


# ---------------------------------------------------------------- 用户


def ensure_user(email, first_name, roles):
    if frappe.db.exists("User", email):
        return frappe.get_doc("User", email)

    from lms.lms.utils import create_user

    return create_user(
        email=email,
        first_name=first_name,
        last_name="",
        full_name=first_name,
        roles=roles,
        ignore_permissions=True,
    )


def set_demo_password(email):
    password = os.environ.get("DEMO_USER_PASSWORD")
    if not password:
        return False
    from frappe.utils.password import update_password

    update_password(email, password)
    return True


# ---------------------------------------------------------------- 课程


def ensure_course(teacher):
    if not frappe.db.exists("LMS Category", {"category": CATEGORY}):
        frappe.get_doc({"doctype": "LMS Category", "category": CATEGORY}).insert(
            ignore_permissions=True, ignore_if_duplicate=True
        )
    category = frappe.db.get_value("LMS Category", {"category": CATEGORY}, "name")

    course = get_or_create(
        "LMS Course",
        {"title": COURSE_TITLE},
        {
            "title": COURSE_TITLE,
            "category": category,
            "tags": "合成数据, 演示",
            "short_introduction": "用合成示例数据走一遍引物验证与口腔菌群海报的完整流程。",
            "description": (
                "<p>本课程是教学平台演示用的示例课程，全部内容为原创短文与合成数据，"
                "仅供演示用途，不对应任何真实班级或真实样本。</p>"
                "<p>学完本课程，你会完成三件可以量化的产出：</p>"
                "<ul>"
                "<li>完成 9 对引物特异性判定；</li>"
                "<li>生成一份含卡方检验的海报；</li>"
                "<li>提交一份 PDF 作业。</li>"
                "</ul>"
                "<p>章节 1 讲引物验证，章节 2 讲口腔菌群海报；两个章节都配一个动手工具，"
                "工具以链接形式打开，导出结果再回到课程里提交。</p>"
            ),
            "published": 1,
            "published_on": now(),
            # 种子以 Administrator 身份运行，LMS Course.validate_instructors() 在新建且
            # 讲师为空时会把创建者（Administrator）自动写进讲师列表。这里先带上演示教师，
            # 那个自动追加就不会触发；下面的清理再兜住"在已有站点上重跑"的情况。
            "instructors": [{"instructor": teacher.name}],
        },
    )

    # 讲师只留演示教师：管理员账号是建站默认账号，出现在讲师栏里像个未清理的测试账号
    # （Gemini 评审 平台-2）。这是种子唯一会移除数据的动作，只动讲师子表。
    stale = [row for row in course.get("instructors") or [] if row.instructor != teacher.name]
    if stale:
        for row in stale:
            course.remove(row)
        course.save(ignore_permissions=True)
    append_once(course, "instructors", "instructor", {"instructor": teacher.name})

    # 课程封面（可选）：没有封面时课程卡片只显示一块深色渐变。
    # 每次都重新上传：素材脚本改了封面之后，重跑种子就能在页面上看到新图，
    # 不用手工去数据库里改（旧文件留在站点里，不影响演示）。
    cover_path = os.path.join(ASSETS_DIR, COVER_FILE)
    if os.path.exists(cover_path):
        cover_url = upload_file(cover_path, COVER_FILE, private=False)
        frappe.db.set_value("LMS Course", course.name, "image", cover_url)
        course.reload()

    return course


def ensure_chapter(course, title):
    chapter = get_or_create(
        "Course Chapter",
        {"course": course.name, "title": title},
        {"course": course.name, "title": title},
    )
    append_once(course, "chapters", "chapter", {"chapter": chapter.name})
    return chapter


def ensure_lesson(course, chapter, title, lesson_content):
    lesson = get_or_create(
        "Course Lesson",
        {"course": course.name, "chapter": chapter.name, "title": title},
        {
            "course": course.name,
            "chapter": chapter.name,
            "title": title,
            "content": lesson_content,
        },
    )
    append_once(chapter, "lessons", "lesson", {"lesson": lesson.name})
    return lesson


# ---------------------------------------------------------------- 测验与作业


def ensure_question(item):
    question = frappe.new_doc("LMS Question")
    question.update(
        {
            "question": item["question"],
            "type": "Choices",
            "multiple": 0,
        }
    )
    for index, option in enumerate(item["options"], start=1):
        question.set(f"option_{index}", option)
        question.set(f"is_correct_{index}", 1 if index == item["correct"] else 0)
    question.insert(ignore_permissions=True)
    return question


def ensure_quiz(course):
    existing = frappe.db.exists("LMS Quiz", {"title": QUIZ_TITLE})
    if existing:
        return frappe.get_doc("LMS Quiz", existing)

    questions = [ensure_question(item) for item in QUIZ_QUESTIONS]
    quiz = frappe.new_doc("LMS Quiz")
    quiz.update(
        {
            "title": QUIZ_TITLE,
            "course": course.name,
            "passing_percentage": 60,
            "total_marks": len(questions),
            "show_answers": 1,
        }
    )
    for question in questions:
        quiz.append("questions", {"question": question.name, "marks": 1})
    quiz.insert(ignore_permissions=True)
    return quiz


def ensure_assignment(course):
    return get_or_create(
        "LMS Assignment",
        {"title": ASSIGNMENT_TITLE},
        {
            "title": ASSIGNMENT_TITLE,
            "type": "PDF",
            "question": ASSIGNMENT_QUESTION,
            "course": course.name,
            "grade_assignment": 1,
            "show_answer": 0,
        },
    )


# ---------------------------------------------------------------- 学员数据


def ensure_enrollment(course, student):
    return get_or_create(
        "LMS Enrollment",
        {"member": student.name, "course": course.name},
        {"member": student.name, "course": course.name},
    )


def ensure_progress(course, student, lessons):
    for lesson in lessons:
        get_or_create(
            "LMS Course Progress",
            {"member": student.name, "lesson": lesson.name, "course": course.name},
            {
                "member": student.name,
                "lesson": lesson.name,
                "course": course.name,
                "status": "Complete",
            },
        )
    from lms.lms.utils import get_course_progress

    progress = get_course_progress(course.name, student.name)
    frappe.db.set_value(
        "LMS Enrollment",
        {"member": student.name, "course": course.name},
        "progress",
        progress,
    )


def own_as(doc, student):
    """把提交的 owner 改成学生本人。

    LMS Student 对作业提交和测验提交只有"本人"权限（doctype 里是 if_owner），
    而种子脚本是以管理员身份建的单据。不改 owner 的话，学生打开自己的作业页会报
    "无权访问此单据"，看不到自己交的东西。
    """
    if doc.owner != student.name:
        frappe.db.set_value(doc.doctype, doc.name, "owner", student.name)
        doc.reload()
    return doc


def ensure_submission(assignment, student, poster_path, teacher):
    existing = frappe.db.exists(
        "LMS Assignment Submission",
        {"assignment": assignment.name, "member": student.name},
    )
    if existing:
        return own_as(frappe.get_doc("LMS Assignment Submission", existing), student)

    attachment = None
    if poster_path and os.path.exists(poster_path):
        attachment = upload_file(poster_path, os.path.basename(poster_path), private=True)

    submission = frappe.new_doc("LMS Assignment Submission")
    submission.update(
        {
            "assignment": assignment.name,
            "member": student.name,
            "assignment_attachment": attachment,
            "answer": "<p>这是我的海报，指标来自抽签结果。</p>",
        }
    )
    submission.insert(ignore_permissions=True)
    return own_as(submission, student)


def grade_submission(submission, status, comments, teacher):
    submission.reload()
    if submission.status == status and submission.comments:
        return
    submission.status = status
    submission.comments = comments
    submission.evaluator = teacher.name
    submission.save(ignore_permissions=True)


def ensure_quiz_submission(quiz, student, course, questions, correct_count):
    existing = frappe.db.exists(
        "LMS Quiz Submission", {"quiz": quiz.name, "member": student.name}
    )
    if existing:
        return own_as(frappe.get_doc("LMS Quiz Submission", existing), student)

    submission = frappe.new_doc("LMS Quiz Submission")
    submission.update(
        {
            "quiz": quiz.name,
            "member": student.name,
            "course": course.name,
            "quiz_title": quiz.title,
            "score_out_of": len(questions),
            "passing_percentage": quiz.passing_percentage,
        }
    )
    for index, question in enumerate(questions):
        is_correct = 1 if index < correct_count else 0
        submission.append(
            "result",
            {
                "question": question.question,
                "question_name": question.name,
                "question_type": "Choices",
                "answer": question.get("option_1") if is_correct else "不确定",
                "is_correct": is_correct,
                "marks": 1 if is_correct else 0,
                "marks_out_of": 1,
            },
        )
    submission.insert(ignore_permissions=True)
    return own_as(submission, student)


# ---------------------------------------------------------------- 主流程


def run():
    wizard_completed = complete_setup_wizard()

    teacher = ensure_user(TEACHER_EMAIL, "演示教师", ["Course Creator", "Batch Evaluator"])
    students = [
        ensure_user(email, name, ["LMS Student"])
        for email, name in zip(STUDENT_EMAILS, STUDENT_NAMES)
    ]
    passwords_set = set_demo_password(TEACHER_EMAIL)
    for student in students:
        passwords_set = set_demo_password(student.name) or passwords_set

    course = ensure_course(teacher)
    chapter_primer = ensure_chapter(course, "引物验证")
    chapter_poster = ensure_chapter(course, "口腔菌群海报")

    lesson_article_1 = ensure_lesson(
        course,
        chapter_primer,
        "什么是引物特异性",
        content([block("markdown", {"text": ARTICLE_PRIMER_HTML})]),
    )
    lesson_week2 = ensure_lesson(
        course,
        chapter_primer,
        "动手：引物验证练习",
        content(
            [
                header("动手：引物验证练习", 2),
                paragraph("打开练习工具，按提示输入引物序列与目标基因，完成比对与判定。"),
                link_button("打开引物验证工具", WEEK2_URL),
                paragraph("练习结束后回到课程，继续做本章节的小测验。"),
            ]
        ),
    )
    quiz = ensure_quiz(course)
    quiz_lesson = ensure_lesson(
        course,
        chapter_primer,
        "引物验证小测验",
        content(
            [
                header("引物验证小测验", 2),
                paragraph("共 5 题，全部为单选题。"),
                block("quiz", {"quiz": quiz.name}),
            ]
        ),
    )
    # 课时保存时 LMS 的钩子可能已经把 quiz.lesson 写好了；先 reload 再比较，避免时间戳不一致。
    quiz.reload()
    if quiz.lesson != quiz_lesson.name:
        quiz.lesson = quiz_lesson.name
        quiz.save(ignore_permissions=True)

    lesson_article_2 = ensure_lesson(
        course,
        chapter_poster,
        "口腔菌群与健康",
        content([block("markdown", {"text": ARTICLE_MICROBIOME_HTML})]),
    )

    video_path = os.path.join(ASSETS_DIR, VIDEO_FILE)
    if os.path.exists(video_path):
        video_url = upload_file(video_path, VIDEO_FILE, private=False)
        video_blocks = [
            header("视频：口腔里的微生物世界", 2),
            block("upload", {"file_url": video_url, "file_type": "webm", "quizzes": []}),
            paragraph("这段视频是本项目用脚本生成的合成演示素材，不含任何第三方影像。"),
        ]
    else:
        video_blocks = [
            header("视频：口腔里的微生物世界", 2),
            paragraph("本课时原本是一段合成演示视频；当前没有找到素材文件，所以这里只保留文字说明。"),
        ]
    lesson_video = ensure_lesson(course, chapter_poster, "视频：口腔里的微生物世界", content(video_blocks))

    lesson_week4 = ensure_lesson(
        course,
        chapter_poster,
        "动手：生成你的海报",
        content(
            [
                header("动手：生成你的海报", 2),
                paragraph("打开海报工具：先抽签确定分析指标，再录入胶图结果，最后生成并导出海报 PDF。"),
                link_button("打开海报工具", WEEK4_URL),
                paragraph("导出 PDF 后回到课程，在下一课时上传。"),
            ]
        ),
    )

    assignment = ensure_assignment(course)
    lesson_assignment = ensure_lesson(
        course,
        chapter_poster,
        "作业：上传你的海报 PDF",
        content(
            [
                header("作业：上传你的海报 PDF", 2),
                block("assignment", {"assignment": assignment.name}),
            ]
        ),
    )

    for student in students:
        ensure_enrollment(course, student)

    # 3 名学生交了作业，2 名做了测验；进度按各自完成情况写。
    submitted = students[:3]
    quizzed = students[:2]
    for student in students:
        done = [lesson_article_1]
        if student in submitted:
            done.extend([lesson_week2, lesson_week4])
        if student in quizzed:
            done.append(quiz_lesson)
        ensure_progress(course, student, done)

    submissions = []
    for index, student in enumerate(submitted):
        poster_path = os.path.join(ASSETS_DIR, POSTER_FILES[index % len(POSTER_FILES)])
        submissions.append(ensure_submission(assignment, student, poster_path, teacher))

    for index, (status, comments) in enumerate(GRADING):
        grade_submission(submissions[index], status, comments, teacher)

    questions = [row.question for row in quiz.get("questions")]
    question_docs = [frappe.get_doc("LMS Question", name) for name in questions]
    ensure_quiz_submission(quiz, quizzed[0], course, question_docs, 5)
    ensure_quiz_submission(quiz, quizzed[1], course, question_docs, 3)

    # 放在最后：教师与学生账号是前面才建的，早调的话他们的界面语言不会被改到。
    set_simplified_chinese()

    return {
        "course": course.name,
        "chapters": [chapter_primer.name, chapter_poster.name],
        "lessons": [
            lesson_article_1.name,
            lesson_week2.name,
            quiz_lesson.name,
            lesson_article_2.name,
            lesson_video.name,
            lesson_week4.name,
            lesson_assignment.name,
        ],
        "quiz": quiz.name,
        "assignment": assignment.name,
        "students": [student.name for student in students],
        "submissions": [submission.name for submission in submissions],
        "passwords_set": passwords_set,
        "setup_wizard_completed": wizard_completed,
        "video_uploaded": os.path.exists(video_path),
    }


if __name__ == "__main__":
    site = os.environ.get("DEMO_SITE", "frontend")
    frappe.init(site=site, sites_path="sites")
    frappe.connect()
    frappe.set_user("Administrator")
    summary = run()
    frappe.db.commit()
    print("SEED_SUMMARY " + json.dumps(summary, ensure_ascii=False))
