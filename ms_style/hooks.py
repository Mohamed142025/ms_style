app_name = "ms_style"
app_title = "MS Style"
app_publisher = "MS Engineering"
app_description = "Premium Frappe Desk Design System"
app_email = "mohameddbs53@gmail.com"
app_license = "mit"

# Apps
# ------------------

# required_apps = []

# Each item in the list will be shown as an app in the apps page
# add_to_apps_screen = [
# 	{
# 		"name": "ms_style",
# 		"logo": "/assets/ms_style/logo.png",
# 		"title": "MS Style",
# 		"route": "/ms_style",
# 		"has_permission": "ms_style.api.permission.has_app_permission"
# 	}
# ]

# Includes in <head>
# ------------------

# include js, css files in header of desk.html
app_include_css = "ms_style.bundle.css"
app_include_js = "ms_style.bundle.js"
web_include_css = "ms_style.bundle.css"
web_include_js = "ms_style_web.bundle.js"

# The Digital Roots ERPNext user guide at /guide/ for signed-in system users (ms_style/guide.py),
# from ms_style/user_guide, copied there by the guide project's tools/export_ms_style.mjs.
page_renderer = ["ms_style.guide.GuidePage"]
after_migrate = [
    "ms_style.ms_style.setup.after_migrate",
    "ms_style.ms_style.document_views.setup",
]

# The login page keeps its navbar (logo and language toggle) whatever the language picker
# setting is (ms_style.ms_style.api.show_login_navbar).
update_website_context = ["ms_style.ms_style.api.show_login_navbar"]

# The employee PWA at /hrms (ms_hrms) in the brand's identity: its theme and its logo.
ms_hrms_pwa_include_css = ["ms_style_pwa.bundle.css"]
ms_hrms_pwa_branding = ["ms_style.ms_style.api.get_pwa_branding"]

# Whether the user may see who opened a document (Ctrl+M, ms_style.ms_style.document_views).
boot_session = "ms_style.ms_style.document_views.boot_session"

# A changed document notifies its creator and its assignees (ms_style.ms_style.notifications).
doc_events = {
    "*": {
        "on_update": "ms_style.ms_style.notifications.notify_on_update",
        "on_update_after_submit": "ms_style.ms_style.notifications.notify_on_update",
        "on_cancel": "ms_style.ms_style.notifications.notify_on_update",
        # Records who opens each document in a desk form.
        "onload": "ms_style.ms_style.document_views.log_view",
    },
}

# include js, css files in header of web template
# web_include_css = "/assets/ms_style/css/ms_style.css"
# web_include_js = "/assets/ms_style/js/ms_style.js"

# include custom scss in every website theme (without file extension ".scss")
# website_theme_scss = "ms_style/public/scss/website"

# include js, css files in header of web form
# webform_include_js = {"doctype": "public/js/doctype.js"}
# webform_include_css = {"doctype": "public/css/doctype.css"}

# include js in page
# page_js = {"page" : "public/js/file.js"}

# include js in doctype views
# doctype_js = {"doctype" : "public/js/doctype.js"}
# doctype_list_js = {"doctype" : "public/js/doctype_list.js"}
# Email Account: Frappe's "Inbox" indicator filter lacks its commas (Invalid filter: default_incoming=No)
doctype_list_js = {"Email Account": "public/js/list/email_account_list.js"}
# doctype_tree_js = {"doctype" : "public/js/doctype_tree.js"}
# doctype_calendar_js = {"doctype" : "public/js/doctype_calendar.js"}

# Svg Icons
# ------------------
# include app icons in desk
# app_include_icons = "ms_style/public/icons.svg"

# Home Pages
# ----------

# application home page (will override Website Settings)
# home_page = "login"

# website user home page (by Role)
# role_home_page = {
# 	"Role": "home_page"
# }

# Generators
# ----------

# automatically create page for each record of this doctype
# website_generators = ["Web Page"]

# automatically load and sync documents of this doctype from downstream apps
# importable_doctypes = [doctype_1]

# Jinja
# ----------

# add methods and filters to jinja environment
# jinja = {
# 	"methods": "ms_style.utils.jinja_methods",
# 	"filters": "ms_style.utils.jinja_filters"
# }

# Installation
# ------------

# before_install = "ms_style.install.before_install"
# A fresh install gets the login fields and the brand's login image without waiting for a migrate.
after_install = "ms_style.ms_style.setup.after_migrate"

# Uninstallation
# ------------

# before_uninstall = "ms_style.uninstall.before_uninstall"
# after_uninstall = "ms_style.uninstall.after_uninstall"

# Integration Setup
# ------------------
# To set up dependencies/integrations with other apps
# Name of the app being installed is passed as an argument

# before_app_install = "ms_style.utils.before_app_install"
# after_app_install = "ms_style.utils.after_app_install"

# Integration Cleanup
# -------------------
# To clean up dependencies/integrations with other apps
# Name of the app being uninstalled is passed as an argument

# before_app_uninstall = "ms_style.utils.before_app_uninstall"
# after_app_uninstall = "ms_style.utils.after_app_uninstall"

# Build
# ------------------
# To hook into the build process

# after_build = "ms_style.build.after_build"

# Desk Notifications
# ------------------
# See frappe.core.notifications.get_notification_config

# notification_config = "ms_style.notifications.get_notification_config"

# Permissions
# -----------
# Permissions evaluated in scripted ways

# permission_query_conditions = {
# 	"Event": "frappe.desk.doctype.event.event.get_permission_query_conditions",
# }
#
# has_permission = {
# 	"Event": "frappe.desk.doctype.event.event.has_permission",
# }

# Document Events
# ---------------
# Hook on document methods and events

# doc_events = {
# 	"*": {
# 		"on_update": "method",
# 		"on_cancel": "method",
# 		"on_trash": "method"
# 	}
# }

# Scheduled Tasks
# ---------------

# scheduler_events = {
# 	"all": [
# 		"ms_style.tasks.all"
# 	],
# 	"daily": [
# 		"ms_style.tasks.daily"
# 	],
# 	"hourly": [
# 		"ms_style.tasks.hourly"
# 	],
# 	"weekly": [
# 		"ms_style.tasks.weekly"
# 	],
# 	"monthly": [
# 		"ms_style.tasks.monthly"
# 	],
# }

# Testing
# -------

# before_tests = "ms_style.install.before_tests"

# Extend DocType Class
# ------------------------------
#
# Specify custom mixins to extend the standard doctype controller.
# extend_doctype_class = {
# 	"Task": "ms_style.custom.task.CustomTaskMixin"
# }

# Overriding Methods
# ------------------------------
#
# override_whitelisted_methods = {
# 	"frappe.desk.doctype.event.event.get_events": "ms_style.event.get_events"
# }
#
# each overriding function accepts a `data` argument;
# generated from the base implementation of the doctype dashboard,
# along with any modifications made in other Frappe apps
# override_doctype_dashboards = {
# 	"Task": "ms_style.task.get_dashboard_data"
# }

# exempt linked doctypes from being automatically cancelled
#
# auto_cancel_exempted_doctypes = ["Auto Repeat"]

# Ignore links to specified DocTypes when deleting documents
# -----------------------------------------------------------

# ignore_links_on_delete = ["Communication", "ToDo"]

# Request Events
# ----------------
# before_request = ["ms_style.utils.before_request"]
# after_request = ["ms_style.utils.after_request"]

# Job Events
# ----------
# before_job = ["ms_style.utils.before_job"]
# after_job = ["ms_style.utils.after_job"]

# User Data Protection
# --------------------

# user_data_fields = [
# 	{
# 		"doctype": "{doctype_1}",
# 		"filter_by": "{filter_by}",
# 		"redact_fields": ["{field_1}", "{field_2}"],
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_2}",
# 		"filter_by": "{filter_by}",
# 		"partial": 1,
# 	},
# 	{
# 		"doctype": "{doctype_3}",
# 		"strict": False,
# 	},
# 	{
# 		"doctype": "{doctype_4}"
# 	}
# ]

# Authentication and authorization
# --------------------------------

# auth_hooks = [
# 	"ms_style.auth.validate"
# ]

# Automatically update python controller files with type annotations for this app.
# export_python_type_annotations = True

# Views recorded for every document (document_views) are kept 180 days unless Log
# Settings says otherwise.
default_log_clearing_doctypes = {"View Log": 180}

# default_log_clearing_doctypes = {
# 	"Logging DocType Name": 30  # days to retain logs
# }

# Translation
# ------------
# List of apps whose translatable strings should be excluded from this app's translations.
# ignore_translatable_strings_from = []

