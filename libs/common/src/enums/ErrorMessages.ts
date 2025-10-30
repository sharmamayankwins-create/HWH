
export const ErrorMessages = {
  en: {
  
    // General
    MISSING_JWT_CONFIG: "Missing JWT configuration: JWT_SECRET or TOKEN_EXPIRE_IN is not set",
    NOT_FOUND: 'Not found.',
    ROLE_NOT_FOUND: 'Role not found.',
    CLIENT_ROLE_NOT_FOUND: 'Client role not found.',
    HASHING_FAILED: "Failed to hash password.",
    SOMETHING_WENT_WRONG: 'Something went wrong!',
    INVALID_LINK: 'Invalid link.',
    NO_PERMISSION: 'No permission to access.',
    IS_CURRENT_WORKING: `Only one experience can be marked as 'Currently Working'.`,
    MAIL_USER_NOT_CONFIGURED: 'Mail user is not configured. Please set MAIL_USER in environment variables.',
    INVALID_FILE_BUFFER:'Invalid file: missing or empty buffer',

    // Google Calendar
    GOOGLE_CALENDAR_SYNC_ENABLED: 'Google Calendar sync enabled.',
    GOOGLE_CALENDAR_NOT_SYNCED: 'Google Calendar is not synced with the user account.',
    GOOGLE_CALENDAR_ACCESS_TOKEN_NOT_FOUND: 'Google access token not found.',
    MISSING_OR_INVALID_TOKEN: 'Missing or invalid token',
    INVALID_TOKEN_PAYLOAD : 'Invalid token payload',
    GOOGLE_CALENDAR_ALREADY_CONNECTED: 'Google Calendar is already connected',
    USERID_NOT_FOUND_IN_STATE_PARAMETER: 'User ID not found in state parameter',
    ERROR_IN_GOOGLE_CALENDAR_CALLBACK:'Error in Google Calendar callback',
    FAILED_TO_DISCONNECT_CALENDAR: 'Failed to disconnect from Google Calendar.',
    GOOGLE_CALENDAR_DISCONNECTED_ERROR: 'Failed to disconnect from Google Calendar.',
    FAILED_TO_CREATE_EVENT:'Failed to connect to Google Calendar.',
    FAILED_TO_FETCH_EVENTS:'Failed to fetch events from Google Calendar.',
    FAILED_TO_CANCEL_EVENT:'Failed to cancel event',
    GOOGLE_CALENDAR_REFRESH_TOKEN_NOT_FOUND:'Refresh token is missing. Cannot refresh access token.',
    ERROR_RETRIEVING_GOOGLE_CALENDAR_TOKENS:'Failed to retrieve Google Calendar tokens.',
    GOOGLE_CALENDAR_REFRESH_TOKEN_REQUIRED:'Refresh token is required to disconnect from Google Calendar.',
    FAILED_TO_SAVE_GOOGLE_CALENDAR_TOKEN: 'Failed to save Google Calendar token.',
    GOOGLE_USER_NOT_FOUND : 'Unable to fetch Google account information.',
    GOOGLE_CALENDAR_TOKENS_NOT_FOUND: 'Google Calendar tokens not found.',
    GOOGLE_CALENDAR_ALREADY_LINKED:'This Google account is already linked with another user.',
    FAILED_TO_FETCH_GOOGLE_USER:'Failed to fetch user by Google ID and email.',
    // User Messages
    USER_FETCH_FAILED: 'Failed to fetch user.',
    USER_ASSOCIATE_WITH_TEAM: `This client is associated with a team.`,
    USER_PROFILE_IMAGE_NOT_FOUND: 'User or profile image not found.',
    FAILED_TO_UPDATE_TIMEZONE: 'Failed to update timezone.',

    // Auth Messages
    EMAIL_NOT_VERIFIED: 'Verification pending! Please verify your email to log in.',
    EMAIL_ALREADY_REGISTERED: 'Email already registered!',
    INVALID_EMAIL: 'Invalid email.',
    REGISTER_FAILURE: 'Failed to register! Try again.',
    LOGIN_FAILURE: 'Login failed.',
    INVALID_CRED: 'Invalid credentials.',
    INVALID_PASSWORD: 'Invalid password.',
    INVALID_TOKEN: 'Invalid token.',
    INVALID_REFRESH_TOKEN: 'Invalid refresh token.',
    INVALID_ACCESS_TOKEN: 'Invalid access token.',
    INVALID_OLD_PASSWORD: 'Invalid old password.',
    FAILED_TO_VERIFY_EMAIL: 'Failed to verify email.',
    EMAIL_IS_REQUIRED: 'Email is required.',
    ALREADY_EXISTS: 'Already exists.',

    //Social Login Setup
    APPLE_CONFIG_ERROR: 'Apple configuration error: APPLE_CLIENT_ID, APPLE_TEAM_ID, APPLE_KEY_ID, and APPLE_CALLBACK_URL must be set.',
    FACEBOOK_CONFIG_ERROR:' Facebook configuration error: FACEBOOK_APP_ID, FACEBOOK_APP_SECRET, and FACEBOOK_CALLBACK_URL must be set.',
    GOOGLE_CONFIG_ERROR: 'Google configuration error: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and REDIRECT_CALLBACK_URI must be set.',
    
    // Client Messages
    CLIENT_NOT_FOUND: 'Client not found.',
    USER_NOT_FOUND: 'User not found.',
    USER_NOT_REGISTERED: 'User not registered.',
    EMAIL_NOT_REGISTERED: 'Email not registered.',
    RESET_INVALID_TOKEN: 'Invalid token for password reset.',
    MAX_LIMIT: 'Only one file can be uploaded at a time.',
    ACCOUNT_DEACTIVATED: 'Your account has been deactivated.',
    CLIENT_ASSOCIATE_WITH_OTHER_COACH: 'You can only purchase assessments for your own clients.',
    CLIENT_ALREADY_ASSOCIATE_WITH_TEAM: 'The client is already linked to this team.',
    CLIENT_ASSOCIATE_WITH_OTHER_TEAM: 'The client is associated with another team.',
    FAILED_TO_CHECK_EMAIL: 'Failed to check email.',
    UNAUTHORIZED_ACCESS: 'Unauthorized access.',

    // Coach
    COACH_NOT_FOUND: 'Coach not found.',
    CREATE_USER_FAIL: 'Failed to create user.',
    UPDATE_USER_FAIL: 'Failed to update user.',
    DELETE_USER_FAIL: 'Failed to delete user.',
    WEEKLY_AVAILABILITY_NOT_FOUND: 'Failed to find weekly availability',
    COACHID_IS_REQUIRED:'Coach Id is required',

    // Company
    COMPANY_NOT_FOUND: 'Company not found.',
    COMPANY_FETCH_FAILED:"Failed to fetch compnay detail",
    COMPANY_ALREADY_EXISTS: 'Company with this name already exists.',
    FAILED_TO_CREATE_COMPANY: 'Failed to create company.',
    INVALID_ID: 'Invaild company ID',
    INVALID_EXPIRATION_DATE: 'Expiration date must be in the future.',
    FAILED_TO_UPDATE_COMPANY: 'Failed to update company.',
    COMPANY_NAME_REQUIRED:'Company name is required.',

    // Notification
    NOTIFICATION_NOT_FOUND: 'Notification not found.',
    NOTIFICATION_UPDATE_FAILED: 'Notification update failed.',
    NOTIFICATION_FETCH_FAILED: 'Failed to fetch notification',
    NOTIFICATION_SEND_FAILED: 'Failed to send notification',
    NOTIFICATION_ALREADY_READ: 'Notification already mark as read',

    //Social platform
    SOCIAL_LOGIN_FAILED: 'Social login failed.',
    INVALID_SOCIAL_TOKEN: 'Invalid social token.',
    INVALID_SOCIAL_PLATFORM: 'Invalid social platform.',
    INVALID_SOCIAL_TYPE: 'Invalid social login type.',
    AUTHORIZATION_CODE_MISSING: 'Authorization code is missing',
    INVALID_AUTHORIZATION_CODE: 'Invalid authorization code',
    REDIRECT_URI_NOT_FOUND: 'Redirect URI is not defined',
    MISSING_ENVIRONMENT_VARIABLE: 'Missing Google OAuth environment variables',

    //CSV upload
    INVALID_DATA: 'Invalid Data',
    VALIDATION_FAILED: 'Validation failed.',
    FIRSTNAME_MISSING: 'FirstName is missing.',
    GENDER_MISSING: 'Gender is missing.',
    EMAIL_MISSING: 'Email is missing.',
    EMAIL_VALID_FORMAT: 'Email must be in a valid format',
    USER_ALREADY_EXISTS: 'User already exists.',
    USER_CREATION_FAILED: 'User creation failed.',
    VALIDATION_FAILED_NO_DATA_SAVED: 'Validation failed. No data saved.',
    INVALID_FILE_DATA_RECIEVED: 'Invalid file data received',
    FIRSTNAME_VALIDATION: 'First name must contain only letters.',
    LASTNAME_VALIDATION: 'Last name must contain only letters.',
    UNEXPECTED_USER_CREATION_ERROR: 'Unexpected user creation error.',
    BATCH_PROCESSING_FAILED: 'An unexpected error occurred while processing the batch.',

    //Coupon
    COUPON_NOT_FOUND: 'Coupon not found',
    INVALID_COUPON_ID: 'Invalid coupon ID.',
    COUPON_ALREDY_EXIST: 'Coupon code already exists.',
    COUPON_UPDATE_FAILED: 'Failed to update coupon',
    INVALID_COUPON_CODE: 'Coupon code must not contain any spaces',
    COUPON_ALREADY_USED: 'Coupon code already used',
    INVALID_COUPON: 'Invalid coupon.',
    COUPON_STATUS_ALREADY_SET:'Coupon status is already set to the same value as provided',

    //Assessment
    FAILED_TO_UPDATE_STATUS: 'Failed to update status',
    FAILED_TO_DELETE_ASSESSMENT: 'Failed to delete assessment',
    QUES_DELETE_FAILURE_MISSING_ID:
      'Failed to delete: Id missing (Proive any of : catgory,dimension or question)',
    INVALID_ASSESSMENT_ID: 'Invalid assessment Id',
    ASSESMENT_NOT_FOUND: 'Assessment Not found',
    PURCHASE_ASSESSMENT_FAILED: 'Assessment purchase failed',
    ASSESMENT_NOT_PURCHASED: 'Access denied. Assessment not purchased.',
    ASSESSMENT_ALREADY_PURCHASED_BY_USER:
      'This assessment has already been purchased by this user.',
    FAILED_TO_CREATE_ASSESSMENT: 'Failed to create assessment.',
    FAILED_TO_UPDATE_ASSESSMENT: 'Failed to update assessment.',
    FAILED_TO_COPY_ASSESSMENT: 'Failed to copy assessment.',
    QUES_DRAG_DROP_FAILURE: 'Failed to drag and drop.',
    ASSESSMENT_EXPIRED: 'Assessment expired.',
    FAILED_TO_CREATE_USER_ASSESSMENT: 'Failed to create user assessment.',
    CANNOT_UPDATE_STATUS_OF_DRAFT_ASSESSMENT:
      'Cannot update status of draft assessment.',
    MAX_USERS_ADDED: 'Max users added, cannot add more users.',
    ADD_USER_LIMIT_EXCEED: 'Add user limit exceeded.',
    SLOTS_REMANING: 'Slots remaining',
    INVALID_TEAM_USERS: 'Invalid team users.',
    FAILED_TO_UPDATE_TIME_RANGE: 'Failed to update time range.',
    ASSESSMENT_ALREADY_BOOKED:'Appointment for selected assessment is already booked',
    USER_ALREADY_HAS_PENDING_BOOKING: 'Booking for this assessment is already scheduled.',
    PUBLISHED_ASSEEEMNT_CANT_BE_DRAFTED: 'Published assessment cannot be saved as draft',
    QUES_CREATE_FAILURE: 'Failed to create question',
    QUES_UPDATE_FAILURE: 'Failed to update question',
    QUES_NOT_FOUND: 'Question not found',
    ANSWER_NOT_FOUND: 'Answer not found',
    ALL_USERS_ALREADY_ADDED: 'There are no more users to add — all users are already included.',
    FAILED_TO_ADD_USERS:'Failed to add users to team.',
    ANSWER_REQUIRED:'Answer Required',
    FAILED_TO_COMPLETE_ASSESSMENT:'Failed to complete assessment.',
    INVLAID_OR_EXPIRED_LINK:'Invalid or Expired Link',
    INVITE_EXPIRED:'Invite Expired',
    TERMS_NOT_ACCEPTED:'Accept Terms & Conditions to procced!',
    UNABLE_TO_FETCH_RESPONDENT_SUMMARY:'Unable to fetch respondent summary',
    ASSESSMENT_ALREADY_COMPLETED:'Assessment already completed!',
    NO_RESPONDENT_TYPE_FOR_THIS_ASSESSMENT:'No respondent type is present for this assessment.',
    NO_INVITEE_COMPLETED_ASSESSMENT:'No user has completed the shared assessment',

    TEAM_ALREADY_HAVE_BOOKING: 'The team already has a booking during this time slot.',
    TEAM_APPOINTMENT_NOT_CREATED:'Failed to create team appointment.',
    ANOTHER_APPOINTMENT_ALREADY_BOOKED_IN_GOOGLE:'Another appointment already booked for the scheduled time in your Google Calendar.',

    //Assessment Category
    FAILED_TO_CREATE_ASSESSMENT_CATEGORY:
      'Failed to create assessment category.',
    FAILED_TO_UPDATE_ASSESSMENT_CATEGORY:
      'Failed to update assessment category.',
    FAILED_TO_DELETE_ASSESSMENT_CATEGORY:
      'Failed to delete assessment category.',
    CATEGORY_ALREADY_EXISTS: 'Category already existed',
    ASSESSMENT_CATEGORY_NOT_FOUND: 'Assessment Category not found',
    CATEGORY_NOT_EXISTED: 'Category not existed',
    FAILED_TO_FETCH_DIMENSION_LIST: 'Failed to fetch dimension list',
    EDITABLE_ACTION_NOT_ALLOWED: 'Editable action not allowed',
    INVALID_CATEGORY_OR_DIMENSION_ID: 'Invalid category or dimension ID',
    ACCEPT_TERMS_TO_PROCEED:'Accept terms & conditions to proceed',
    USER_ASSESSMENT_DOESNOT_EXIST:'user assessment does not exist',
    ASSESSMENT_ALREDAY_COMPLETED:'Assessment already completed.',
    FAILED_TO_UPDATE_USER_ASSESSMENT:'Failed to update user assessment',

    //Dimesion
    DIMENSION_NOT_FOUND: 'Dimension not found',
    DIMENSION_ALREADY_EXISTS: 'Dimension already existed',
    FAILED_TO_CREATE_DIMENSION: 'Failed to create dimension',
    FAILED_TO_UPDATE_DIMENSION: 'Failed to update dimension',
    FAILED_TO_DELETE_DIMENSION: 'Failed to delete dimension',
    DIMENSION_NAME_REQUIRED: 'Dimension name is required.',
    DIMENSION_CANNOT_BE_EDITED: 'Dimeison cannot be edited.',

    //CHANGE PASSWORD
    PASSWORD_CAN_NOT_BE_SAME: `Old and new password can't be same`,

    // FAQ
    FAQ_NOT_FOUND: 'FAQ not found.',

    //Upload Max size limit reach
    FILE_SIZE_EXCEED: 'Upload failed: Only files up to 5MB are allowed.',
    FAILED_TO_UPLOAD_FILE: 'Failed to upload file.',
    FILE_EXTENSION_MISSING:'Invalid file: missing extension',
    EMAIL_ASSOCIATE_WITH_ADMIN: 'This email is associated with admin account.',
    EMAIL_ASSOCIATE_WITH_COACH: 'This email is associated with coach account.',

    // Support ticket
    TICKET_NOT_FOUND: 'Support ticket not found.',

    // Global code
    GLOBAL_CODE_FETCH_FAILED:"Failed to fetch global code",
    GLOBAL_CODE_NOT_FOUND: 'Global code not found.',
    GLOBAL_CODE_ALREADY_EXISTS: 'Global code already exists.',
    CANNOT_DELETE_GLOBAL_CODE: 'Cannot delete global code.',
    INVALID_GLOBALCODE: 'Invalide global code Id',
    CANNOT_EDIT_GLOBAL_CODE: 'This global code is not editable.',
    GLOBAL_CODE_CATEGORY_NOT_FOUND: 'Global code category not found.',
    GLOBAL_CODE_CATEGORY_NOT_EDITIBLE:
      'Global code for this category cannot be aded/updated',

    // Appointment
    APPOINTMENT_NOT_FOUND: 'Appointment not found.',
    BLOCK_TIME_NOT_FOUND: 'Block time not found.',
    APPOINTMENT_CANCEL_WINDOW_PASSED:
      'Appointment can only be cancelled 15 minutes before the scheduled time.',
    COACH_NOT_AVAILABLE_THIS_DAY: 'Coach not available on this day.',
    COACH_NOT_AVAILABLE_THIS_TIME: 'Requested time is outside available hours.',
    TIME_SLOT_ALREADY_BOOKED: 'Time slot already booked.',
    CAN_NOT_ADD_BLOCK_OFF_TIME:
      'You already have an appointment in this time range. Cancel it before setting block-off time.',
    APPOINTMENT_ALREADY_BOOKED_BY_CLIENT:
      'Appointment is already booked by the client.',
    APPOINTMENT_NOT_STARTED_YET:
      'You cannot mark an upcoming appointment as complete.',
    BLOCK_TIME_ALREADY_EXISTS: 'Block time already exists.',
    CANNOT_BOOK_PAST_APPOINTMENT: 'Cannot book past appointment.',
    ANOTHER_APPOINTMENT_ALREADY_BOOKED: 'Another appointment is already booked at the same time.',
    CANNOT_CANCEL_TEAM_APPOINTMENT:'No permission to cancel team appointment.',
    APPOINTMENT_PAYMENT_FAILED:'Payment Failed.',

    //Co-Branding Company
    CO_BRANDING_ID_REQUIRED: 'Co-branding ID is required.',
    CO_BRANDING_NOT_FOUND: 'Co-branding record not found.',
    CO_BRAND_NAME_ALREADY_EXISTS: 'Co-brand name already exists.',

    //Team
    TEAM_NAME_ALREADY_EXIST: 'Team name already exists.',
    FAILED_TO_CREATE_TEAM: 'Failed to create team.',
    FAILED_TO_ADD_TEAM_MEMBER: 'Failed to create Team Members.',
    ORG_NAME_ALREADY_EXIST: 'Organization name already exist.',
    FAILED_TO_CREATE_ORG: 'Failed to create organization.',
    TEAM_CONTACT_PERSON_REQUIRED: 'Select one member as a team contact person',
    TEAM_CONTACT_PERSON_ONLY_ONE_ALLOWED:
      'Only one contact person is allowed per team',
    TEAM_ALREADY_HAS_ACTIVE_ASSESSMENT: 'Team already have active assessment.',
    FAILED_TO_SHARE_ASSESSMENT_TO_MEMBERS:
      'Failed to share assessment to team members.',
    FAILED_TO_FETCH_TEAM_DETAIL: 'Failed to fetch team details',
    TEAM_NOT_FOUND: 'Team not found',
    FAILED_TO_DELETE_TEAM: 'Failed to delete team',
    FAILED_TO_DELETE_TEAM_MEMBER: 'Failed to delete team member.',
    CANNOT_DELETE_CONTACT_PERSON: 'Cannot delete contact person.',
    FAILED_TO_ASSIGN_COACH: 'Failed to assign coach to team.',
    FAILED_TO_UPDATE_TEAM_ASSESSMENT: 'Failed to update team assessment.',
    TEAM_ASSESSMENT_UPDATE_NOT_ALLOWED: 'Team assessment update not allowed.',
    FAILED_TO_REMOVE_MEDIA: 'Failed to remove media.',
    INVALID_MEDIA_TYPE: 'Invalid media type provided.',
    START_DATE_CANNOT_BE_IN_PAST: 'Start date cannot be in the past.',
    START_TIME_CANNOT_BE_IN_PAST: 'Start time cannot be in the past.',
    FAILED_TO_UPDATE_TEAM: 'Failed to update team.',
    INVALID_DATE:'Invalid date provided.',


    //JWT
    MISSING_AUTHENTICATION_TOKEN: 'Missing authentication token',
    INVALID_AUTHENTICATION_TOKEN: 'Invalid or expired token',
    NO_ACCESS_TOKEN_PROVIDED: 'No access token provided',
    NO_REFRESH_TOKEN_PROVIDED: 'No refresh token provided',
    JWT_EXPIRED: 'Token has expired',
    INVALID_ACCEPT_LANGUAGE_HEADER: 'Invalid or missing Accept-Language header',
    MISSING_HEADER: 'Missing headers in request',

    //Report
    TEAM_ASSESSMENT_NOT_FOUND: 'Team assessment not found',
    REPORT_ALREADY_GENERATED: 'Report already generated',
    NO_TEAM_REPORT_TO_GENERATE: "No team assessment is available for report generation.",

    // Translation Messages
    TEXT_TARGET_LANG_REQUIRED: "Both text and target language are required.",
    FAILED_TO_TRANSLATE_TEXT: "Failed to translate text.",

    // S3 Messages
    S3_FILE_EMPTY: 'File not found or empty',
    FAILED_TO_UPLOAD_FILE_IN_S3: 'Failed to upload file to S3.',
    FAILED_TO_DELETE_FILE_IN_S3: 'Failed to delete file from S3.',
    FAILED_TO_UPLAOD_PDF_IN_S3: 'Failed to upload PDF to S3.',
    EMPTY_CSV: 'CSV file is empty or contains only headers.',

    //Respondent Type
    RESPONDENT_ALREADY_EXISTS:'Respondent already exists.',
    FAILED_TO_UPDATE_RESPONDENT:'Failed to update respondent.',
    FAILED_TO_UPDATE_RESPONDENT_STATUS:'Failed to update respondent status',
    RESPONDENT_NOT_FOUND:"Respondent not found",

    // Shared Assessment 
    FAILED_TO_SEND_INVITE:'Faild to invite usrs',
    FAILED_TO_SAVE_GENERATED_REPORT: 'Failed to save generated reprot',
    
    //Appointment Type
    FAILED_TO_CREATE_APPOINTMENT_TYPE: 'Failed to create appointment type.',
    APPOINTMENT_TYPE_NOT_FOUND:'Appointment type not found',
    INVALID_PRICE_FOR_PAID_APPOINTMENT: 'Please provide a valid price for a paid appointment type.',
    INVALID_DURATION:'Duration must be greater than 0.',
    APPOINTMENT_TYPE_UPDATE_FAILED: 'Failed to update appointment type.',
    APPOINTMENT_TYPE_DELETE_FAILED: 'Failed to delete appointment type.',
    FAILED_TO_FETCH_APPOINTMENT_TYPE: 'Failed to fetch appointment type.',
    APPOINTMENT_TYPE_IN_USE: 'Cannot delete appointment type as it is associated with existing appointments.',
    APPOINTMENT_TYPE_STATUS_ALREADY_SET:'Appointment type status is already set to the same value as provided.',
    APPOINTMENT_TYPE_ALREADY_EXISTS: 'Appointment type with this name already exists.',
    FAILED_TO_DELETE_APPOINTMENT_TYPE: 'Failed to delete appointment type.',
    FAILED_TO_UPDATE_APPOINTMENT_TYPE: 'Failed to update appointment type.',
    PAYMENT_FAILED_APPOINTMENT_NOT_BOOKED:'Payment Failed! Unable to book appointment.',
    CARD_TOKEN_IS_REQUIRED:'Card Token is required',

    //Subcoach
    SUBCOACH_CANNOT_BE_SAME_AS_COACH:'Co-coach cannot be the same as the coach.',
    INVLAID_SUBCOACH_ID:'Invalid co-coach id.',

    // Course
    COURSE_NOT_FOUND: 'Course not found.',
    FAILED_TO_CREATE_COURSE: 'Failed to create course.',
    FAILED_TO_UPDATE_COURSE: 'Failed to update course.',
    FAILED_TO_DELETE_COURSE: 'Failed to delete course.',

    // Lesson
    LESSON_NOT_FOUND: 'Lesson not found.',
    LESSON_ALREADY_EXISTS: 'Lesson with this name already exists.',
    FAILED_TO_CREATE_LESSON: 'Failed to create lesson.',
    FAILED_TO_UPDATE_LESSON: 'Failed to update lesson.',
    FAILED_TO_DELETE_LESSON: 'Failed to delete lesson.',

    // Course Bundle
    FAILED_TO_CREATE_BUNDLE: 'Failed to create bundle',
    BUNDLE_ALREADY_EXISTS: 'Bundle with this name already exists.',
    FAILED_TO_UPDATE_BUNDLE: 'Failed to update bundle.',
    BUNDLE_NOT_FOUND: 'Bundle not found.',
    FAILED_TO_DELETE_BUNDLE: 'Failed to delete bundle.',
    BUNDLE_UPDATE_FAILED: 'Failed to update bundle status.',
    BUNDLE_STATUS_ALREADY_SET:'Bundle status is already set to the same value as provided.',

  },
  es: {
    // General
    NOT_FOUND: 'No encontrado.',
    ROLE_NOT_FOUND: 'Rol no encontrado.',
    CLIENT_ROLE_NOT_FOUND: 'Rol de cliente no encontrado.',
    HASHING_FAILED: "Error al encriptar la contraseña.",
    SOMETHING_WENT_WRONG: '¡Algo salió mal!',
    INVALID_LINK: 'Enlace inválido.',
    NO_PERMISSION: 'Sin permiso para acceder.',
    IS_CURRENT_WORKING: `Solo una experiencia puede marcarse como 'Actualmente trabajando'.`,

    // User Messages
    USER_FETCH_FAILED: 'Error al obtener el usuario.',
    USER_ASSOCIATE_WITH_TEAM: `Este cliente está asociado con un equipo.`,
    USER_PROFILE_IMAGE_NOT_FOUND: 'Usuario o imagen de perfil no encontrada.',

    // Auth Messages
    EMAIL_NOT_VERIFIED: '¡Verificación pendiente! Por favor verifica tu correo electrónico para iniciar sesión.',
    EMAIL_ALREADY_REGISTERED: '¡Correo electrónico ya registrado!',
    INVALID_EMAIL: 'Correo electrónico inválido.',
    REGISTER_FAILURE: '¡Error al registrarse! Inténtalo de nuevo.',
    LOGIN_FAILURE: 'Error de inicio de sesión.',
    INVALID_CRED: 'Credenciales inválidas.',
    INVALID_PASSWORD: 'Contraseña inválida.',
    INVALID_TOKEN: 'Token inválido.',
    INVALID_REFRESH_TOKEN: 'Token de actualización inválido.',
    INVALID_ACCESS_TOKEN: 'Token de acceso inválido.',
    INVALID_OLD_PASSWORD: 'Contraseña antigua inválida.',
    FAILED_TO_VERIFY_EMAIL: 'Error al verificar el correo electrónico.',
    EMAIL_IS_REQUIRED: 'El correo electrónico es obligatorio.',
    ALREADY_EXISTS: 'Ya existe.',

    // Client Messages
    CLIENT_NOT_FOUND: 'Cliente no encontrado.',
    USER_NOT_FOUND: 'Usuario no encontrado.',
    USER_NOT_REGISTERED: 'Usuario no registrado.',
    EMAIL_NOT_REGISTERED: 'Correo electrónico no registrado.',
    RESET_INVALID_TOKEN: 'Token inválido para restablecer la contraseña.',
    MAX_LIMIT: 'Solo se puede subir un archivo a la vez.',
    ACCOUNT_DEACTIVATED: 'Tu cuenta ha sido desactivada.',
    CLIENT_ASSOCIATE_WITH_OTHER_COACH: 'Solo puedes comprar evaluaciones para tus propios clientes.',
    CLIENT_ALREADY_ASSOCIATE_WITH_TEAM: 'El cliente ya está vinculado a este equipo.',
    CLIENT_ASSOCIATE_WITH_OTHER_TEAM: 'El cliente está asociado con otro equipo.',
    FAILED_TO_CHECK_EMAIL: 'Error al verificar el correo electrónico.',
    UNAUTHORIZED_ACCESS: 'Acceso no autorizado.',

    // Coach
    COACH_NOT_FOUND: 'Coach no encontrado.',
    CREATE_USER_FAIL: 'Error al crear el usuario.',
    UPDATE_USER_FAIL: 'Error al actualizar el usuario.',
    DELETE_USER_FAIL: 'Error al eliminar el usuario.',
    WEEKLY_AVAILABILITY_NOT_FOUND: 'No se encontró la disponibilidad semanal',

    // Company
    COMPANY_NOT_FOUND: 'Empresa no encontrada.',
    COMPANY_FETCH_FAILED:"Error al obtener los detalles de la empresa",
    COMPANY_ALREADY_EXISTS: 'Ya existe una empresa con este nombre.',
    FAILED_TO_CREATE_COMPANY: 'Error al crear la empresa.',
    INVALID_ID: 'ID de empresa inválido',
    INVALID_EXPIRATION_DATE: 'La fecha de expiración debe ser en el futuro.',
    FAILED_TO_UPDATE_COMPANY: 'Error al actualizar la empresa.',
    COMPANY_NAME_REQUIRED:'El nombre de la empresa es obligatorio.',

    // Notification
    NOTIFICATION_NOT_FOUND: 'Notificación no encontrada.',
    NOTIFICATION_UPDATE_FAILED: 'Error al actualizar la notificación.',
    NOTIFICATION_FETCH_FAILED: 'Error al obtener la notificación',
    NOTIFICATION_SEND_FAILED: 'Error al enviar la notificación',
    NOTIFICATION_ALREADY_READ: 'La notificación ya está marcada como leída',

    //Social platform
    SOCIAL_LOGIN_FAILED: 'Error de inicio de sesión social.',
    INVALID_SOCIAL_TOKEN: 'Token social inválido.',
    INVALID_SOCIAL_PLATFORM: 'Plataforma social inválida.',
    AUTHORIZATION_CODE_MISSING: 'Falta el código de autorización',
    INVALID_AUTHORIZATION_CODE: 'Código de autorización inválido',
    REDIRECT_URI_NOT_FOUND: 'No se ha definido el URI de redirección',
    MISSING_ENVIRONMENT_VARIABLE: 'Faltan variables de entorno de Google OAuth',

    //CSV upload
    INVALID_DATA: 'Datos inválidos',
    VALIDATION_FAILED: 'Validación fallida.',
    FIRSTNAME_MISSING: 'Falta el nombre.',
    GENDER_MISSING: 'Falta el género.',
    EMAIL_MISSING: 'Falta el correo electrónico.',
    EMAIL_VALID_FORMAT: 'El correo electrónico debe tener un formato válido',
    USER_ALREADY_EXISTS: 'El usuario ya existe.',
    USER_CREATION_FAILED: 'Error al crear el usuario.',
    VALIDATION_FAILED_NO_DATA_SAVED: 'Validación fallida. No se guardaron datos.',
    INVALID_FILE_DATA_RECIEVED: 'Datos de archivo inválidos recibidos',
    FIRSTNAME_VALIDATION: 'El nombre solo debe contener letras.',
    LASTNAME_VALIDATION: 'El apellido solo debe contener letras.',
    UNEXPECTED_USER_CREATION_ERROR: 'Error inesperado al crear el usuario.',
    BATCH_PROCESSING_FAILED: 'Ocurrió un error inesperado al procesar el lote.',

    //Coupon
    COUPON_NOT_FOUND: 'Cupón no encontrado',
    INVALID_COUPON_ID: 'ID de cupón inválido.',
    COUPON_ALREDY_EXIST: 'El código de cupón ya existe.',
    COUPON_UPDATE_FAILED: 'Error al actualizar el cupón',
    INVALID_COUPON_CODE: 'El código de cupón no debe contener espacios',
    COUPON_ALREADY_USED: 'El código de cupón ya ha sido usado',
    INVALID_COUPON: 'Cupón inválido.',

    //Assessment
    FAILED_TO_UPDATE_STATUS: 'Error al actualizar el estado',
    FAILED_TO_DELETE_ASSESSMENT: 'Error al eliminar la evaluación',
    QUES_DELETE_FAILURE_MISSING_ID:
      'Error al eliminar: Falta el ID (Proporcione cualquiera de: categoría, dimensión o pregunta)',
    INVALID_ASSESSMENT_ID: 'ID de evaluación inválido',
    ASSESMENT_NOT_FOUND: 'Evaluación no encontrada',
    PURCHASE_ASSESSMENT_FAILED: 'Error al comprar la evaluación',
    ASSESMENT_NOT_PURCHASED: 'Acceso denegado. Evaluación no comprada.',
    ASSESSMENT_ALREADY_PURCHASED_BY_USER:
      'Esta evaluación ya ha sido comprada por este usuario.',
    FAILED_TO_CREATE_ASSESSMENT: 'Error al crear la evaluación.',
    FAILED_TO_UPDATE_ASSESSMENT: 'Error al actualizar la evaluación.',
    FAILED_TO_COPY_ASSESSMENT: 'Error al copiar la evaluación.',
    QUES_DRAG_DROP_FAILURE: 'Error al arrastrar y soltar.',
    ASSESSMENT_EXPIRED: 'Evaluación expirada.',
    FAILED_TO_CREATE_USER_ASSESSMENT: 'Error al crear la evaluación de usuario.',
    CANNOT_UPDATE_STATUS_OF_DRAFT_ASSESSMENT:
      'No se puede actualizar el estado de una evaluación en borrador.',
    MAX_USERS_ADDED: 'Se ha alcanzado el máximo de usuarios, no se pueden agregar más.',
    ADD_USER_LIMIT_EXCEED: 'Se ha excedido el límite de usuarios agregados.',
    SLOTS_REMANING: 'Plazas restantes',
    INVALID_TEAM_USERS: 'Usuarios de equipo inválidos.',
    FAILED_TO_UPDATE_TIME_RANGE: 'Error al actualizar el rango de tiempo.',
    ASSESSMENT_ALREADY_BOOKED:'La cita para la evaluación seleccionada ya está reservada',
    USER_ALREADY_HAS_PENDING_BOOKING: 'La reserva para esta evaluación ya está programada.',
    PUBLISHED_ASSEEEMNT_CANT_BE_DRAFTED: 'La evaluación publicada no puede guardarse como borrador',
    QUES_CREATE_FAILURE: 'Error al crear la pregunta',
    QUES_UPDATE_FAILURE: 'Error al actualizar la pregunta',
    QUES_NOT_FOUND: 'Pregunta no encontrada',
    ANSWER_NOT_FOUND: 'Respuesta no encontrada',
    ALL_USERS_ALREADY_ADDED: 'No hay más usuarios para agregar: todos los usuarios ya están incluidos.',
    FAILED_TO_ADD_USERS:'Error al agregar usuarios al equipo.',

    //Assessment Category
    FAILED_TO_CREATE_ASSESSMENT_CATEGORY:
      'Error al crear la categoría de evaluación.',
    FAILED_TO_UPDATE_ASSESSMENT_CATEGORY:
      'Error al actualizar la categoría de evaluación.',
    FAILED_TO_DELETE_ASSESSMENT_CATEGORY:
      'Error al eliminar la categoría de evaluación.',
    CATEGORY_ALREADY_EXISTS: 'La categoría ya existe',
    ASSESSMENT_CATEGORY_NOT_FOUND: 'Categoría de evaluación no encontrada',
    CATEGORY_NOT_EXISTED: 'Categoría no existente',
    FAILED_TO_FETCH_DIMENSION_LIST: 'Error al obtener la lista de dimensiones',
    EDITABLE_ACTION_NOT_ALLOWED: 'Acción editable no permitida',
    INVALID_CATEGORY_OR_DIMENSION_ID: 'ID de categoría o dimensión inválido',
    ACCEPT_TERMS_TO_PROCEED:'Acepta los términos y condiciones para continuar',

    //Respondent Type
    RESPONDENT_ALREADY_EXISTS:'Respondent already exists.',

    //Dimesion
    DIMENSION_NOT_FOUND: 'Dimensión no encontrada',
    DIMENSION_ALREADY_EXISTS: 'La dimensión ya existe',
    FAILED_TO_CREATE_DIMENSION: 'Error al crear la dimensión',
    FAILED_TO_UPDATE_DIMENSION: 'Error al actualizar la dimensión',
    FAILED_TO_DELETE_DIMENSION: 'Error al eliminar la dimensión',
    DIMENSION_NAME_REQUIRED: 'El nombre de la dimensión es obligatorio.',
    DIMENSION_CANNOT_BE_EDITED: 'La dimensión no puede ser editada.',

    //CHANGE PASSWORD
    PASSWORD_CAN_NOT_BE_SAME: `La contraseña antigua y la nueva no pueden ser iguales`,

    // FAQ
    FAQ_NOT_FOUND: 'FAQ no encontrada.',

    //Upload Max size limit reach
    FILE_SIZE_EXCEED: 'Error de carga: Solo se permiten archivos de hasta 5MB.',
    FAILED_TO_UPLOAD_FILE: 'Error al subir el archivo.',

    EMAIL_ASSOCIATE_WITH_ADMIN: 'Este correo electrónico está asociado a una cuenta de administrador.',
    EMAIL_ASSOCIATE_WITH_COACH: 'Este correo electrónico está asociado a una cuenta de coach.',

    // Support ticket
    TICKET_NOT_FOUND: 'Ticket de soporte no encontrado.',

    // Global code
    GLOBAL_CODE_FETCH_FAILED:"Error al obtener el código global",
    GLOBAL_CODE_NOT_FOUND: 'Código global no encontrado.',
    GLOBAL_CODE_ALREADY_EXISTS: 'El código global ya existe.',
    CANNOT_DELETE_GLOBAL_CODE: 'No se puede eliminar el código global.',
    INVALID_GLOBALCODE: 'ID de código global inválido',
    CANNOT_EDIT_GLOBAL_CODE: 'Este código global no se puede editar.',
    GLOBAL_CODE_CATEGORY_NOT_FOUND: 'Categoría de código global no encontrada.',
    GLOBAL_CODE_CATEGORY_NOT_EDITIBLE:
      'No se puede agregar/actualizar el código global para esta categoría',

    // Appointment
    APPOINTMENT_NOT_FOUND: 'Cita no encontrada.',
    BLOCK_TIME_NOT_FOUND: 'Bloque de tiempo no encontrado.',
    APPOINTMENT_CANCEL_WINDOW_PASSED:
      'La cita solo puede cancelarse 15 minutos antes de la hora programada.',
    COACH_NOT_AVAILABLE_THIS_DAY: 'Coach no disponible este día.',
    COACH_NOT_AVAILABLE_THIS_TIME: 'La hora solicitada está fuera del horario disponible.',
    TIME_SLOT_ALREADY_BOOKED: 'Franja horaria ya reservada.',
    CAN_NOT_ADD_BLOCK_OFF_TIME:
      'Ya tienes una cita en este rango de tiempo. Cancélala antes de establecer el tiempo bloqueado.',
    APPOINTMENT_ALREADY_BOOKED_BY_CLIENT:
      'La cita ya está reservada por el cliente.',
    APPOINTMENT_NOT_STARTED_YET:
      'No puedes marcar una cita próxima como completada.',
    BLOCK_TIME_ALREADY_EXISTS: 'El bloque de tiempo ya existe.',
    CANNOT_BOOK_PAST_APPOINTMENT: 'No se puede reservar una cita pasada.',
    ANOTHER_APPOINTMENT_ALREADY_BOOKED: 'Ya hay otra cita reservada en el mismo horario.',
    CANNOT_CANCEL_TEAM_APPOINTMENT: 'Sin acceso para cancelar la cita del equipo',
    ANOTHER_APPOINTMENT_ALREADY_BOOKED_IN_GOOGLE:'Otra cita ya está reservada para la hora programada en el calendario',


    //Co-Branding Company
    CO_BRANDING_ID_REQUIRED: 'Se requiere el ID de co-branding.',
    CO_BRANDING_NOT_FOUND: 'Registro de co-branding no encontrado.',
    CO_BRAND_NAME_ALREADY_EXISTS: 'El nombre de co-brand ya existe.',

    //Team
    TEAM_NAME_ALREADY_EXIST: 'El nombre del equipo ya existe.',
    FAILED_TO_CREATE_TEAM: 'Error al crear el equipo.',
    FAILED_TO_ADD_TEAM_MEMBER: 'Error al crear los miembros del equipo.',
    ORG_NAME_ALREADY_EXIST: 'El nombre de la organización ya existe.',
    FAILED_TO_CREATE_ORG: 'Error al crear la organización.',
    TEAM_CONTACT_PERSON_REQUIRED: 'Selecciona un miembro como persona de contacto del equipo',
    TEAM_CONTACT_PERSON_ONLY_ONE_ALLOWED:
      'Solo se permite una persona de contacto por equipo',
    TEAM_ALREADY_HAS_ACTIVE_ASSESSMENT: 'El equipo ya tiene una evaluación activa.',
    FAILED_TO_SHARE_ASSESSMENT_TO_MEMBERS:
      'Error al compartir la evaluación con los miembros del equipo.',
    FAILED_TO_FETCH_TEAM_DETAIL: 'Error al obtener los detalles del equipo',
    TEAM_NOT_FOUND: 'Equipo no encontrado',
    FAILED_TO_DELETE_TEAM: 'Error al eliminar el equipo',
    FAILED_TO_DELETE_TEAM_MEMBER: 'Error al eliminar el miembro del equipo.',
    CANNOT_DELETE_CONTACT_PERSON: 'No se puede eliminar la persona de contacto.',
    FAILED_TO_ASSIGN_COACH: 'Error al asignar coach al equipo.',
    FAILED_TO_UPDATE_TEAM_ASSESSMENT: 'Error al actualizar la evaluación del equipo.',
    TEAM_ASSESSMENT_UPDATE_NOT_ALLOWED: 'No se permite actualizar la evaluación del equipo.',
    FAILED_TO_REMOVE_MEDIA: 'Error al eliminar el archivo multimedia.',
    INVALID_MEDIA_TYPE: 'Tipo de archivo multimedia inválido.',
    START_DATE_CANNOT_BE_IN_PAST: 'La fecha de inicio no puede estar en el pasado.',
    START_TIME_CANNOT_BE_IN_PAST: 'La hora de inicio no puede estar en el pasado.',
    FAILED_TO_UPDATE_TEAM: 'Error al actualizar el equipo.',

    //JWT
    MISSING_AUTHENTICATION_TOKEN: 'Falta el token de autenticación',
    INVALID_AUTHENTICATION_TOKEN: 'Token inválido o expirado',
    NO_ACCESS_TOKEN_PROVIDED: 'No se proporcionó el token de acceso',
    NO_REFRESH_TOKEN_PROVIDED: 'No se proporcionó el token de actualización',
    JWT_EXPIRED: 'El token ha expirado',
    INVALID_ACCEPT_LANGUAGE_HEADER: 'Encabezado Accept-Language inválido o faltante',
    MISSING_HEADER: 'Faltan encabezados en la solicitud',

    //Report
    TEAM_ASSESSMENT_NOT_FOUND: 'Evaluación de equipo no encontrada',
    REPORT_ALREADY_GENERATED: 'Informe ya generado',
    NO_TEAM_REPORT_TO_GENERATE: "No hay evaluación de equipo disponible para generar el informe.",

    // Translation Messages
    TEXT_TARGET_LANG_REQUIRED: "Se requieren tanto el texto como el idioma de destino.",
    FAILED_TO_TRANSLATE_TEXT: "Error al traducir el texto.",

    // S3 Messages
    S3_FILE_EMPTY: 'Archivo no encontrado o vacío',
    FAILED_TO_UPLOAD_FILE_IN_S3: 'Error al subir el archivo a S3.',
    FAILED_TO_DELETE_FILE_IN_S3: 'Error al eliminar el archivo de S3.',
    FAILED_TO_UPLAOD_PDF_IN_S3: 'Error al subir el PDF a S3.',
    EMPTY_CSV: 'El archivo CSV está vacío o solo contiene encabezados.',


    //Appointment Type
    FAILED_TO_CREATE_APPOINTMENT_TYPE: 'Error al crear el tipo de cita.',
    APPOINTMENT_TYPE_NOT_FOUND: 'Tipo de cita no encontrado.',
    INVALID_PRICE_FOR_PAID_APPOINTMENT: 'Por favor, proporcione un precio válido para un tipo de cita de pago.',
    INVALID_DURATION: 'La duración debe ser mayor que 0.',
    APPOINTMENT_TYPE_UPDATE_FAILED: 'Error al actualizar el tipo de cita.',
    APPOINTMENT_TYPE_DELETE_FAILED: 'Error al eliminar el tipo de cita.',
    FAILED_TO_FETCH_APPOINTMENT_TYPE: 'Error al obtener el tipo de cita.',
    APPOINTMENT_TYPE_IN_USE: 'No se puede eliminar el tipo de cita porque está asociado con citas existentes.',
    APPOINTMENT_TYPE_STATUS_ALREADY_SET: 'El estado del tipo de cita ya está establecido con el mismo valor proporcionado.',
    APPOINTMENT_TYPE_ALREADY_EXISTS: 'Ya existe un tipo de cita con este nombre.',
    FAILED_TO_DELETE_APPOINTMENT_TYPE: 'No se pudo eliminar el tipo de cita.',
    FAILED_TO_UPDATE_APPOINTMENT_TYPE: 'No se pudo actualizar el tipo de cita.',


    // Course
    COURSE_NOT_FOUND: 'Curso no encontrado.',
    FAILED_TO_CREATE_COURSE: 'Error al crear el curso.',
    FAILED_TO_UPDATE_COURSE: 'Error al actualizar el curso.',
    FAILED_TO_DELETE_COURSE: 'Error al eliminar el curso.',

    // Lesson
    LESSON_NOT_FOUND: 'Lección no encontrada.',
    LESSON_ALREADY_EXISTS: 'Ya existe una lección con este nombre.',
    FAILED_TO_CREATE_LESSON: 'Error al crear la lección.',
    FAILED_TO_UPDATE_LESSON: 'Error al actualizar la lección.',
    FAILED_TO_DELETE_LESSON: 'Error al eliminar la lección.',


    // Course Bundle (Spanish)
    FAILED_TO_CREATE_BUNDLE: 'No se pudo crear el paquete.',
    BUNDLE_ALREADY_EXISTS: 'Ya existe un paquete con este nombre.',
    FAILED_TO_UPDATE_BUNDLE: 'No se pudo actualizar el paquete.',
    BUNDLE_NOT_FOUND: 'Paquete no encontrado.',
    FAILED_TO_DELETE_BUNDLE: 'No se pudo eliminar el paquete.',
    BUNDLE_UPDATE_FAILED: 'No se pudo actualizar el estado del paquete.',
    BUNDLE_STATUS_ALREADY_SET: 'El estado del paquete ya está establecido con el mismo valor proporcionado.',

  }
}
