export const ResponseMessages = {
  en: {
    // Auth
    REGISTER_SUCCESS: 'Registered successfully. Please verify your email address.',
    FORGOT_EMAIL_SEND_SUCCESS:
      "We've sent you a password reset link. Please check your email to proceed.",
    LOGIN_SUCCESS: 'Logged in successfully.',
    PASSWORD_RESET_SUCCESSFULLY: 'Your password has been reset successfully.',
    EMAIL_VERIFIED_SUCCESSFULLY: 'Your email has been verified successfully.',
    TOKEN_VERIFIED_SUCCESSFULLY: 'Token verified successfully.',
    PASSWORD_CHANGED_SUCCESSFULLY: 'Your password has been changed successfully.',
    TIMEZONE_UPDATED_SUCCESSFULLY: 'Timezone updated successfully.',

    // Client
    SUCCESS: 'Success',
    ADD_CLIENT_SUCCESS: 'Client added successfully.',
    UPDATE_CLIENT_SUCCESS: 'Client updated successfully.',
    UPDATE_CLIENT_FAIL: 'Failed to update client.',
    ADD_CLIENT_FAIL: 'Failed to add client.',
    REMOVE_CLIENT_SUCCESS: 'Client removed successfully.',
    REMOVE_CLIENT_FAIL: 'Failed to remove client.',
    CLIENT_ACTIVATED: 'Client has been activated.',
    CLIENT_DEACTIVATED: 'Client has been deactivated.',
    TOGGLE_CLIENT_STATUS_FAIL: 'Failed to change client status.',
    FETCH_CLIENT_SUCCESS: 'Client retrieved successfully.',
    FETCH_CLIENT_FAIL: 'Failed to retrieve client.',
    FETCH_CLIENTS_SUCCESS: 'Clients retrieved successfully.',
    FETCH_CLIENTS_FAIL: 'Failed to retrieve clients.',
    EMAIL_NOT_REGISTER_WITH_HWH: 'Email is not registered with HWH.',
    CLIENTS_LINK_WITH_TEAM_SUCCESS:
      'Clients have been successfully linked to the team.',
    REMOVE_CLIENT_FROM_TEAM:
      'Client has been removed from the team successfully.',
    EMAIL_IS_AVAILABLE: 'Email is available.',

    // Coach
    ADD_COACH_SUCCESS: 'Coach added successfully.',
    UPDATE_COACH_SUCCESS: 'Coach updated successfully.',
    REMOVE_COACH_SUCCESS: 'Coach removed successfully.',
    COACH_ACTIVATED: 'Coach has been activated.',
    COACH_DEACTIVATED: 'Coach has been deactivated.',
    FETCH_COACHES_SUCCESS: 'Coaches fetched successfully.',
    FETCH_COACH_FAIL: 'Coach fetch failed.',
    COACH_ASSIGNED_SUCCESS: 'Coach assigned successfully.',
    COACH_ASSIGNED_FAIL: 'Coach assignment failed.',
    WEEKLY_AVAILABILITY_SAVED: 'Weekly availability saved successfully',
    FETCH_WEEKLY_AVAILABILITY_SUCCESS:
      'Weekly availability fetched successfully.',
    CREATE_BLOCK_TIME_SUCCESS: 'Block time created successfully',
    GET_BLOCK_TIME_SUCCESS: 'Block time featched successfully',
    REMOVE_BLOCK_TIME_SUCCESS: 'Block time removed successfully.',

    // Assessment
    ASESSMENT_CREATED_SUCCESS: 'Assessment created successfully',
    FETCH_ASSESSMENT_SUCCESS: 'Assessment list found.',
    ASSESSMENT_UPDATE_SUCCESS: 'Assessment updated successfully.',
    UPLOAD_CSV_SUCCESS: 'CSV processed successfully.',
    UPLOAD_CSV_FAIL: 'Failed to upload CSV.',
    ASSESSMENT_DELETE_SUCCESS: 'Assessment Deleted Successfully.',
    QUESTION_CREATED_SUCCESS: 'Question Created Successfully.',
    QUES_DELETED_SUCCESSFULLY: 'Question Deleted Successfully.',
    QUESTION_LIST_SUCCESS: 'Questions list retrived successfully.',
    QUES_UPDATED_SUCCESSFULLY: 'Question updated successfully.',
    ASSESSMENT_COPIED_SUCCESSFULLY: 'Assessment copied successfully.',
    DRAGGED_SUCCESS: 'Sequence updated successfully.',
    SAVED_AS_DRAFT: 'Assessment saved as Draft.',
    PUBLISHED_SUCCESS: 'Assessment published successfully.',
    ANSWERS_SAVED_SUCCESS: 'Answers saved successfully.',
    CALCULATIONS_SUCCESS: 'Calculations fetched successfully.',
    ASSESSMENT_PURCHASED: 'Assessment purchased successfully.',
    PAYMENT_HISTORY_SUCCESS: 'Payment history fetched successfully.',
    REPORT_LIST_FETCHED: 'Report list fetched successfully',
    STATUS_UPDATED_SUCCESS: 'Status updated successfully.',
    USER_ADDED_SUCCESS: 'User added successfully.',
    TIME_RANGE_UPDATED_SUCCESS: 'Time range updated successfully.',
    DELETED_SUCCESSFULLY: 'Deleted successfully',
    REPORT_FILE_CREATED_SUCCESS: 'File created successfully',
    


    //Assessment Category
    ASESSMENT_CATEGORY_LIST_SUCCESS:
      'Assessment categories found successfully.',
    ASESSMENT_CATEGORY_LIST_FOUND: 'Categories fetched successfully.',
    ASESSMENT_CATEGORY_CREATED_SUCCESS:
      'Assessment category created successfully.',
    ASESSMENT_CATEGORY_UPDATED_SUCCESS:
      'Assessment category updated successfully.',
    ASESSMENT_CATEGORY_DELETED_SUCCESS:
      'Assessment category deleted successfully.',
    ASESSMENT_CATEGORY_FOUND_SUCCESS: 'Category fetched successfully.',
    ASSESSMENT_TYPE_FOUND_SUCCESS:'Assessment types found successfully.',

    //Respondent Types
    RESPONDENT_LIST_FOUND_SUCCESS:'Respondents list found successfully.',
    RESPONDENT_CREATED_SUCCESS:'Respondent created successfully.',
    RESPONDENT_UPDATED_SUCCESS:'Respondent updated successfully.',
    RESPONDENT_ACTIVATED_SUCCESS:'Respondent activated successfully.',
    RESPONDENT_DEACTIVATED_SUCCESS:'Respondent deactivated successfully.',
    RESPONDENT_DELETED_SUCCESS:'Respondent deleted successfully.',


    //Dimensions
    DIMENSION_FOUND_SUCCESS: 'Dimension fetched successfully.',
    DIMENSIONS_CREATED_SUCCESS: 'Dimension created successfully.',
    DIMENSIONS_UPDATED_SUCCESS: 'Dimension updated successfully.',
    DIMENSIONS_DELETED_SUCCESS: 'Dimension deleted successfully.',
    CATEGORY_DIMENSION_FETCHED_SUCCESS:
      'Category along with dimensions fetched successfully.',
    CATEGORY_DIMENSIONS_FETCHED_SUCCESS:
      'All dimensions of the category fetched successfully.',
    DIMENSION_DELETED_SUCCESS:'Dimension deleted successfully',

    // Notification
    NOTIFICATION_SEND_SUCCESS: 'Notification send successfully',
    NOTIFICATION_NOT_FOUND: 'Notification not found',
    NOTIFICATION_READ_SUCCESSFULLY: 'Notification read successfully',
    NOTIFICATION_UNREAD_SUCCESSFULLY: 'Notification unread successfully',
    NOTIFICATION_DELETED_SUCCESS: 'Notifications deleted successfully',
    NOTIFICATION_FETCHED_SUCCESS: 'Notification fetched successfully',
    NOTIFICATION_DELETED_SUCCESSFULLY: 'Notification deleted successfully.',
    NOTIFICATION_FETCHED_SUCCESSFULLY: 'Notification fetched successfully.',
    NOTIFICATION_FETCHED_ALL_SUCCESSFULLY:
      'All Notifications fetched successfully.',
    NOTIFICATION_CREATE_SUCCESS: 'Notification created successfully.',
    NOTIFICATIONS_MARKED_AS_READ_SUCCESSFULLY:
      'All unread notifications have been marked as read.',

    // Global
    GLOBAL_CODES_LIST: 'Global codes list.',
    GLOBAL_CODES_CATEGORIES_LIST: 'Global codes categories list.',
    GLOBAL_CODE_UPDATED: 'Global code updated successfully.',
    GLOBAL_CODE_CREATED: 'Global code created successfully.',
    GLOBAL_CODE_DELETED: 'Global code deleted successfully.',

    FILE_UPLOADED_SUCCESSFULLY: 'File uploaded successfully.',
    EMAIL_SEND_SUCCESS: 'Email sent successfully.',

    //Company
    FETCH_COMPANY_SUCCESS: 'Company fetched successfully.',
    COMPANY_UPDATED: 'Company detail updated successfully.',
    COMPANY_CREATED: 'Company created successfully.',

    // Coupon
    COUPON_CREATED: 'Coupon created successfully.',
    COUPON_UPDATED: 'Coupon updated successfully.',
    COUPON_DELETED: 'Coupon deleted successfully.',
    FETCH_COUPON_SUCCESS: 'Coupon fetched successfully.',
    COUPON_ACTIVATED: 'Coupon activated successfully.',
    COUPON_DEACTIVATED: 'Coupon dectivated successfully.',
    COUPON_APPLIED_SUCCESSFULLY: 'Coupon applied successfully.',

    // Profile
    EDUCATION_DETAIL_ADDED: 'Education added successfully.',
    EDUCATION_DETAIL_UPDATED: 'Education updated successfully.',
    EXPERIENCE_DETAIL_ADDED: 'Experience added successfully.',
    EXPERIENCE_DETAIL_UPDATED: 'Experience updated successfully.',
    SPECIALIZATION_DETAIL_ADDED: 'Specialization added successfully.',
    SPECIALIZATION_DETAIL_UPDATED: 'Specialization updated successfully.',
    CERTIFICATION_DETAIL_ADDED: 'Certification added successfully.',
    CERTIFICATION_DETAIL_UPDATED: 'Certification updated successfully.',
    HWH_EXPERIENCE_DETAIL_ADDED: 'HWH Experience added successfully.',
    HWH_EXPERIENCE_DETAIL_UPDATED: 'HWH Experience updated successfully.',
    EDUCATION_REMOVE_SUCCESS: 'Education removed successfully.',
    EXPERIENCE_REMOVE_SUCCESS: 'Experience removed successfully.',
    SPECIALIZATION_REMOVE_SUCCESS: 'Specialization removed successfully.',
    CERTIFICATION_REMOVE_SUCCESS: 'Certification removed successfully.',
    HWH_EXPERIENCE_REMOVE_SUCCESS: 'HWH Experience removed successfully.',
    REMOVE_SUCCESS: 'Removed successfully.',
    GET_PROFILE_DATA_SUCCESS: 'Get profile data successfully.',
    DETAIL_ADDED: 'Detail added successfully.',
    DETAIL_UPDATED: 'Detail updated successfully.',
    DETAIL_FEATCHED: 'Detail fetched successfully.',
    PROFILE_UPDATED: 'Profile updated successfully.',
    PROFILE_IMAGE_REMOVE_SUCCESS: 'Profile image Removed successfully.',

    // FAQ
    FAQ_CREATED: 'FAQ created successfully.',
    FAQ_UPDATED: 'FAQ updated successfully.',
    FAQ_DELETED: 'FAQ deleted successfully.',
    FETCH_FAQ_SUCCESS: 'FAQ fetched successfully.',
    FAQ_ACTIVATED: 'Selected question has been activated.',
    FAQ_DEACTIVATED: 'Selected question has been deactivated.',

    //Social platform
    REDIRECT_TO_GOOGLE: 'Redirecting to Google for authentication',
    REDIRECT_TO_FACEBOOK: 'Redirecting to Facebook for authentication',
    REDIRECT_TO_LINKEDIN: 'Redirecting to LinkedIn for authentication',
    REDIRECT_TO_APPLE: 'Redirecting to Apple for authentication',

    //Testimony
    TESTIMONY_ADDED_SUCCESS: 'Testimony added succcessfully.',
    TESTIMONY_UPDATED_SUCCESS: 'Testimony updated succcessfully.',
    TESTIMONY_LIST_FOUND_SUCCESS: 'Testimony list fetched succcessfully.!',
    TESTIMONY_DELETED_SUCCESS: 'Testimony deleted successfully.',

    //Upload
    PROFILE_PIC_REMOVED_SUCCESS: 'Profile image removed successfully.',
    COMPANY_LOGO_REMOVED_SUCCESS: 'Company logo removed successfully.',

    //Category
    CATEGORY_UPDATED_SUCCESS: 'Category updated successfully',
    CATEGORY_DELETED_SUCCESS:'Category deleted successfully',
    CATEGORY_DIMENSIONS: 'Category along with dimensions fetched successfully',

    //Report
    GENERATE_REPORT: ' Report generated successfully',
    REPORT_GENERATED_SUCCESS: 'Report generated successfully.',
    FAILED_TO_GENERATE_REPORT: 'Failed to generate report.',

    // Support Ticket
    TICKET_CREATED: 'Support Ticket created successfully.',
    TICKET_UPDATED: 'Support Ticket updated successfully.',
    TICKET_DELETED: 'Support Ticket deleted successfully.',
    FETCH_TICKET_SUCCESS: 'Support Ticket fetched successfully.',
    TICKET_DELETED_SUCCESS: 'Support Ticket deleted successfully.',
    MESSAGE_SEND_SUCCESS: 'Support message sent successfully.',
    TICKET_STATUS_CLOSE: 'Support ticket closed successfully.',

    // Appointment
    BLOCK_TIME_UPDATED: 'Block time updated successfully',
    APPOINTMENT_TYPE_LIST: 'Appointment types fetched successfully',
    AVAILABLE_SLOTS_LIST: 'Available slots fetched successfully',
    APPOINTMENT_BOOKED: 'Appointment booked successfully',
    APPOINTMENTS_LIST: 'Appointments fetched successfully',
    MARK_AS_COMPLETED: 'Appointment marked as completed successfully',
    CANCEL_APPOINTMENT: 'Appointment has been cancelled successfully',
    APPOINTMENT_FETCHED: 'Appointment fetched successfully',

    // Dashboard
    GET_DASHBOARD_COUNTS_SUCCESS: 'Dashboard counts fetched successfully.',

    // Co-Branding Company
    CO_BRANDING_COMPANY_CREATED: 'Co-branding details added successfully.',
    CO_BRANDING_COMPANY_UPDATED: 'Co-branding details updated successfully.',
    CO_BRANDING_COMPANY_FETCHED_SUCCESS:
      'Co-branding details fetched successfully.',
    COBRANDING_LOGO_REMOVED_SUCCESS: 'Co-branding logo removed successfullly.',
    ORG_CREATED_SUCCESS: 'Organization created successfully.',
    ORG_FOUND_SUCCESS: 'Organizations found successfully.',
    TEAM_CREATED_SUCCESS: 'Team created successfully.',
    TEAM_LIST_FOUND_SUCCESS: 'Team list found successfully.',
    ASSESSMENT_SHARED_SUCCESS: 'Assessment shared successfully.',
    TEAM_DELETED_SUCCESS: 'Team deleted successfully.',
    TEAM_MEMEBER_DELETED_SUCCESS: 'Team member deleted successfully.',
    TEAM_UPDATED_SUCCESSFULLY: 'Team updated successfully.',
    COACH_ASSIGNED_TO_TEAM_SUCCESS: 'Assigned coach to team successfully.',
    MEDIA_REMOVED_SUCCESS: 'Media removed successfully.',
    INVITE_SENT_SUCCESS:'Invitation sent successfully',
    INVITAIONS_FETCH_SUCCESS:'Invitations fetched successfully.',
    INVITAIONS_SENT_SUCCESS:'Invitation sent successfully.',
    ALL_USERS_ALREADY_INVITED:'All users are already invited in this assessment',
    INVITAION_FETCHED_SUCCESS:'Invitation detail fetched successfully.',

   //Respondednt
    RESPONDENT_LIST_SUCCESS:'Respondent list found successfully.',

    //Google Calendar
    GOOGLE_CALENDAR_SYNC_SUCCESS: 'Google Calendar synced successfully.',
    GOOGLE_CALENDAR_UNSYNC_SUCCESS: 'Google Calendar unsynced successfully.',
    GOOGLE_CALENDAR_DISCONNECTED_SUCCESS: 'Google Calendar disconnected successfully.',

    //APPOINTMENT_TYPES
    CREATE_APPOINTMENT_TYPE_SUCCESS:'Appointment types created successfully.',
    LIST_APPOINTMENT_TYPES_SUCCESS: 'List of appointment types found successfully.',
    GET_APPOINTMENT_TYPE_SUCCESS: 'Appointment type fetched successfully.',
    UPDATE_APPOINTMENT_TYPE_SUCCESS: 'Appointment type updated successfully.',
    DELETE_APPOINTMENT_TYPE_SUCCESS: 'Appointment type deleted successfully.',
    APPOINTMENT_TYPES_ACTIVATED: 'Appointment types have been activated.',
    APPOINTMENT_TYPES_DEACTIVATED: 'Appointment types have been deactivated.',

    //Subcaoch
    SUBCOACH_ASSIGNED_TO_TEAM_SUCCESS: 'Assigned co-coach to team successfully.',
    SUBCOACH_UNASSIGNED_FROM_TEAM_SUCCESS: 'Unassigned co-coach from team successfully.',
  
    // Course
    COURSE_LIST_FOUND: 'Course list retrieved successfully.',
    COURSE_FOUND_SUCCESS: 'Course found successfully.',
    COURSE_CREATED_SUCCESS: 'Course created successfully.',
    COURSE_UPDATED_SUCCESS: 'Course updated successfully.',
    COURSE_DELETED_SUCCESS: 'Course deleted successfully.',

    // Lesson
    LESSON_LIST_FOUND: 'Lesson list retrieved successfully.',
    LESSON_FOUND_SUCCESS: 'Lesson found successfully.',
    LESSON_CREATED_SUCCESS: 'Lesson created successfully.',
    LESSON_UPDATED_SUCCESS: 'Lesson updated successfully.',
    LESSON_DELETED_SUCCESS: 'Lesson deleted successfully.',

    // Bundle
    BUNDLE_CREATED_SUCCESS: 'Bundle created successfully.',
    BUNDLE_FOUND_SUCCESS: 'Bundle found successfully.',
    BUNDLE_UPDATED_SUCCESS: 'Bundle updated successfully.',
    BUNDLE_LIST_FOUND: 'Bundle list retrieved successfully.',
    BUNDLE_DELETED_SUCCESS: 'Bundle deleted successfully.',
    BUNDLE_ACTIVATED: 'Bundle has been activated successfully.',
    BUNDLE_DEACTIVATED: 'Bundle has been deactivated successfully.',
    BUNDLE_PUBLISHED_SUCCESS: 'Bundle published successfully.',
    BUNDLE_SAVED_AS_DRAFT: 'Bundle saved as Draft.',
  },
  es:{
    // Auth
    REGISTER_SUCCESS: 'Registrado exitosamente. Por favor verifica tu dirección de correo electrónico.',
    FORGOT_EMAIL_SEND_SUCCESS: 'Te hemos enviado un enlace para restablecer tu contraseña. Por favor revisa tu correo electrónico para continuar.',
    LOGIN_SUCCESS: 'Inicio de sesión exitoso.',
    PASSWORD_RESET_SUCCESSFULLY: 'Tu contraseña ha sido restablecida exitosamente.',
    EMAIL_VERIFIED_SUCCESSFULLY: 'Tu correo electrónico ha sido verificado exitosamente.',
    TOKEN_VERIFIED_SUCCESSFULLY: 'Token verificado exitosamente.',
    PASSWORD_CHANGED_SUCCESSFULLY: 'Tu contraseña ha sido cambiada exitosamente.',
    TIMEZONE_UPDATED_SUCCESSFULLY: 'Zona horaria actualizada exitosamente.',

    // Client
    SUCCESS: 'Éxito',
    ADD_CLIENT_SUCCESS: 'Cliente agregado exitosamente.',
    UPDATE_CLIENT_SUCCESS: 'Cliente actualizado exitosamente.',
    UPDATE_CLIENT_FAIL: 'Error al actualizar el cliente.',
    ADD_CLIENT_FAIL: 'Error al agregar el cliente.',
    REMOVE_CLIENT_SUCCESS: 'Cliente eliminado exitosamente.',
    REMOVE_CLIENT_FAIL: 'Error al eliminar el cliente.',
    CLIENT_ACTIVATED: 'El cliente ha sido activado.',
    CLIENT_DEACTIVATED: 'El cliente ha sido desactivado.',
    TOGGLE_CLIENT_STATUS_FAIL: 'Error al cambiar el estado del cliente.',
    FETCH_CLIENT_SUCCESS: 'Cliente obtenido exitosamente.',
    FETCH_CLIENT_FAIL: 'Error al obtener el cliente.',
    FETCH_CLIENTS_SUCCESS: 'Clientes obtenidos exitosamente.',
    FETCH_CLIENTS_FAIL: 'Error al obtener los clientes.',
    EMAIL_NOT_REGISTER_WITH_HWH: 'El correo electrónico no está registrado con HWH.',
    CLIENTS_LINK_WITH_TEAM_SUCCESS: 'Los clientes han sido vinculados exitosamente al equipo.',
    REMOVE_CLIENT_FROM_TEAM: 'El cliente ha sido eliminado del equipo exitosamente.',
    EMAIL_IS_AVAILABLE: 'El correo electrónico está disponible.',

    // Coach
    ADD_COACH_SUCCESS: 'Coach agregado exitosamente.',
    UPDATE_COACH_SUCCESS: 'Coach actualizado exitosamente.',
    REMOVE_COACH_SUCCESS: 'Coach eliminado exitosamente.',
    COACH_ACTIVATED: 'El coach ha sido activado.',
    COACH_DEACTIVATED: 'El coach ha sido desactivado.',
    FETCH_COACHES_SUCCESS: 'Coaches obtenidos exitosamente.',
    FETCH_COACH_FAIL: 'Error al obtener el coach.',
    COACH_ASSIGNED_SUCCESS: 'Coach asignado exitosamente.',
    COACH_ASSIGNED_FAIL: 'Error al asignar el coach.',
    WEEKLY_AVAILABILITY_SAVED: 'Disponibilidad semanal guardada exitosamente.',
    FETCH_WEEKLY_AVAILABILITY_SUCCESS: 'Disponibilidad semanal obtenida exitosamente.',
    CREATE_BLOCK_TIME_SUCCESS: 'Bloque de tiempo creado exitosamente.',
    GET_BLOCK_TIME_SUCCESS: 'Bloque de tiempo obtenido exitosamente.',
    REMOVE_BLOCK_TIME_SUCCESS: 'Bloque de tiempo eliminado exitosamente.',

    // Assessment
    ASESSMENT_CREATED_SUCCESS: 'Evaluación creada exitosamente.',
    FETCH_ASSESSMENT_SUCCESS: 'Lista de evaluaciones encontrada.',
    ASSESSMENT_UPDATE_SUCCESS: 'Evaluación actualizada exitosamente.',
    UPLOAD_CSV_SUCCESS: 'CSV procesado exitosamente.',
    UPLOAD_CSV_FAIL: 'Error al subir el CSV.',
    ASSESSMENT_DELETE_SUCCESS: 'Evaluación eliminada exitosamente.',
    QUESTION_CREATED_SUCCESS: 'Pregunta creada exitosamente.',
    QUES_DELETED_SUCCESSFULLY: 'Pregunta eliminada exitosamente.',
    QUESTION_LIST_SUCCESS: 'Lista de preguntas obtenida exitosamente.',
    QUES_UPDATED_SUCCESSFULLY: 'Pregunta actualizada exitosamente.',
    ASSESSMENT_COPIED_SUCCESSFULLY: 'Evaluación copiada exitosamente.',
    DRAGGED_SUCCESS: 'Secuencia actualizada exitosamente.',
    SAVED_AS_DRAFT: 'Evaluación guardada como borrador.',
    PUBLISHED_SUCCESS: 'Evaluación publicada exitosamente.',
    ANSWERS_SAVED_SUCCESS: 'Respuestas guardadas exitosamente.',
    CALCULATIONS_SUCCESS: 'Cálculos obtenidos exitosamente.',
    ASSESSMENT_PURCHASED: 'Evaluación comprada exitosamente.',
    PAYMENT_HISTORY_SUCCESS: 'Historial de pagos obtenido exitosamente.',
    REPORT_LIST_FETCHED: 'Lista de reportes obtenida exitosamente.',
    STATUS_UPDATED_SUCCESS: 'Estado actualizado exitosamente.',
    USER_ADDED_SUCCESS: 'Usuario agregado exitosamente.',
    TIME_RANGE_UPDATED_SUCCESS: 'Rango de tiempo actualizado exitosamente.',
    DELETED_SUCCESSFULLY: 'Eliminado exitosamente.',
    REPORT_FILE_CREATED_SUCCESS: 'Archivo creado exitosamente.',

    //Assessment Category
    ASESSMENT_CATEGORY_LIST_SUCCESS: 'Categorías de evaluación encontradas exitosamente.',
    ASESSMENT_CATEGORY_LIST_FOUND: 'Categorías obtenidas exitosamente.',
    ASESSMENT_CATEGORY_CREATED_SUCCESS: 'Categoría de evaluación creada exitosamente.',
    ASESSMENT_CATEGORY_UPDATED_SUCCESS: 'Categoría de evaluación actualizada exitosamente.',
    ASESSMENT_CATEGORY_DELETED_SUCCESS: 'Categoría de evaluación eliminada exitosamente.',
    ASESSMENT_CATEGORY_FOUND_SUCCESS: 'Categoría obtenida exitosamente.',

    //Dimensions
    DIMENSION_FOUND_SUCCESS: 'Dimensión obtenida exitosamente.',
    DIMENSIONS_CREATED_SUCCESS: 'Dimensión creada exitosamente.',
    DIMENSIONS_UPDATED_SUCCESS: 'Dimensión actualizada exitosamente.',
    DIMENSIONS_DELETED_SUCCESS: 'Dimensión eliminada exitosamente.',
    CATEGORY_DIMENSION_FETCHED_SUCCESS: 'Categoría junto con dimensiones obtenida exitosamente.',
    CATEGORY_DIMENSIONS_FETCHED_SUCCESS: 'Todas las dimensiones de la categoría obtenidas exitosamente.',

    // Notification
    NOTIFICATION_SEND_SUCCESS: 'Notificación enviada exitosamente.',
    NOTIFICATION_NOT_FOUND: 'Notificación no encontrada.',
    NOTIFICATION_READ_SUCCESSFULLY: 'Notificación leída exitosamente.',
    NOTIFICATION_UNREAD_SUCCESSFULLY: 'Notificación marcada como no leída exitosamente.',
    NOTIFICATION_DELETED_SUCCESS: 'Notificaciones eliminadas exitosamente.',
    NOTIFICATION_FETCHED_SUCCESS: 'Notificación obtenida exitosamente.',
    NOTIFICATION_DELETED_SUCCESSFULLY: 'Notificación eliminada exitosamente.',
    NOTIFICATION_FETCHED_SUCCESSFULLY: 'Notificación obtenida exitosamente.',
    NOTIFICATION_FETCHED_ALL_SUCCESSFULLY: 'Todas las notificaciones obtenidas exitosamente.',
    NOTIFICATION_CREATE_SUCCESS: 'Notificación creada exitosamente.',
    NOTIFICATIONS_MARKED_AS_READ_SUCCESSFULLY: 'Todas las notificaciones no leídas han sido marcadas como leídas exitosamente.',

    // Global
    GLOBAL_CODES_LIST: 'Lista de códigos globales.',
    GLOBAL_CODES_CATEGORIES_LIST: 'Lista de categorías de códigos globales.',
    GLOBAL_CODE_UPDATED: 'Código global actualizado exitosamente.',
    GLOBAL_CODE_CREATED: 'Código global creado exitosamente.',
    GLOBAL_CODE_DELETED: 'Código global eliminado exitosamente.',

    FILE_UPLOADED_SUCCESSFULLY: 'Archivo subido exitosamente.',
    EMAIL_SEND_SUCCESS: 'Correo electrónico enviado exitosamente.',

    //Company
    FETCH_COMPANY_SUCCESS: 'Empresa obtenida exitosamente.',
    COMPANY_UPDATED: 'Detalle de la empresa actualizado exitosamente.',
    COMPANY_CREATED: 'Empresa creada exitosamente.',

    // Coupon
    COUPON_CREATED: 'Cupón creado exitosamente.',
    COUPON_UPDATED: 'Cupón actualizado exitosamente.',
    COUPON_DELETED: 'Cupón eliminado exitosamente.',
    FETCH_COUPON_SUCCESS: 'Cupón obtenido exitosamente.',
    COUPON_ACTIVATED: 'Cupón activado exitosamente.',
    COUPON_DEACTIVATED: 'Cupón desactivado exitosamente.',
    COUPON_APPLIED_SUCCESSFULLY: 'Cupón aplicado exitosamente.',

    // Profile
    EDUCATION_DETAIL_ADDED: 'Educación agregada exitosamente.',
    EDUCATION_DETAIL_UPDATED: 'Educación actualizada exitosamente.',
    EXPERIENCE_DETAIL_ADDED: 'Experiencia agregada exitosamente.',
    EXPERIENCE_DETAIL_UPDATED: 'Experiencia actualizada exitosamente.',
    SPECIALIZATION_DETAIL_ADDED: 'Especialización agregada exitosamente.',
    SPECIALIZATION_DETAIL_UPDATED: 'Especialización actualizada exitosamente.',
    CERTIFICATION_DETAIL_ADDED: 'Certificación agregada exitosamente.',
    CERTIFICATION_DETAIL_UPDATED: 'Certificación actualizada exitosamente.',
    HWH_EXPERIENCE_DETAIL_ADDED: 'Experiencia HWH agregada exitosamente.',
    HWH_EXPERIENCE_DETAIL_UPDATED: 'Experiencia HWH actualizada exitosamente.',
    EDUCATION_REMOVE_SUCCESS: 'Educación eliminada exitosamente.',
    EXPERIENCE_REMOVE_SUCCESS: 'Experiencia eliminada exitosamente.',
    SPECIALIZATION_REMOVE_SUCCESS: 'Especialización eliminada exitosamente.',
    CERTIFICATION_REMOVE_SUCCESS: 'Certificación eliminada exitosamente.',
    HWH_EXPERIENCE_REMOVE_SUCCESS: 'Experiencia HWH eliminada exitosamente.',
    REMOVE_SUCCESS: 'Eliminado exitosamente.',
    GET_PROFILE_DATA_SUCCESS: 'Datos del perfil obtenidos exitosamente.',
    DETAIL_ADDED: 'Detalle agregado exitosamente.',
    DETAIL_UPDATED: 'Detalle actualizado exitosamente.',
    DETAIL_FEATCHED: 'Detalle obtenido exitosamente.',
    PROFILE_UPDATED: 'Perfil actualizado exitosamente.',
    PROFILE_IMAGE_REMOVE_SUCCESS: 'Imagen de perfil eliminada exitosamente.',

    // FAQ
    FAQ_CREATED: 'FAQ creado exitosamente.',
    FAQ_UPDATED: 'FAQ actualizado exitosamente.',
    FAQ_DELETED: 'FAQ eliminado exitosamente.',
    FETCH_FAQ_SUCCESS: 'FAQ obtenido exitosamente.',
    FAQ_ACTIVATED: 'Pregunta seleccionada ha sido activada.',
    FAQ_DEACTIVATED: 'Pregunta seleccionada ha sido desactivada.',

    //Social platform
    REDIRECT_TO_GOOGLE: 'Redirigiendo a Google para autenticación.',
    REDIRECT_TO_FACEBOOK: 'Redirigiendo a Facebook para autenticación.',
    REDIRECT_TO_LINKEDIN: 'Redirigiendo a LinkedIn para autenticación.',
    REDIRECT_TO_APPLE: 'Redirigiendo a Apple para autenticación.',

    //Testimony
    TESTIMONY_ADDED_SUCCESS: 'Testimonio agregado exitosamente.',
    TESTIMONY_UPDATED_SUCCESS: 'Testimonio actualizado exitosamente.',
    TESTIMONY_LIST_FOUND_SUCCESS: 'Lista de testimonios obtenida exitosamente.',
    TESTIMONY_DELETED_SUCCESS: 'Testimonio eliminado exitosamente.',

    //Upload
    PROFILE_PIC_REMOVED_SUCCESS: 'Imagen de perfil eliminada exitosamente.',
    COMPANY_LOGO_REMOVED_SUCCESS: 'Logo de la empresa eliminado exitosamente.',

    //Category
    CATEGORY_UPDATED_SUCCESS: 'Categoría actualizada exitosamente.',
    CATEGORY_DELETED_SUCCESS: 'Categoría eliminada exitosamente.',
    CATEGORY_DIMENSIONS: 'Categoría junto con dimensiones obtenida exitosamente.',

    //Report
    GENERATE_REPORT: 'Reporte generado exitosamente.',
    REPORT_GENERATED_SUCCESS: 'Reporte generado exitosamente.',
    FAILED_TO_GENERATE_REPORT: 'Error al generar el reporte.',

    // Support Ticket
    TICKET_CREATED: 'Ticket de soporte creado exitosamente.',
    TICKET_UPDATED: 'Ticket de soporte actualizado exitosamente.',
    TICKET_DELETED: 'Ticket de soporte eliminado exitosamente.',
    FETCH_TICKET_SUCCESS: 'Ticket de soporte obtenido exitosamente.',
    TICKET_DELETED_SUCCESS: 'Ticket de soporte eliminado exitosamente.',
    MESSAGE_SEND_SUCCESS: 'Mensaje de soporte enviado exitosamente.',
    TICKET_STATUS_CLOSE: 'Ticket de soporte cerrado exitosamente.',

    // Appointment
    BLOCK_TIME_UPDATED: 'Bloque de tiempo actualizado exitosamente.',
    APPOINTMENT_TYPE_LIST: 'Tipos de cita obtenidos exitosamente.',
    AVAILABLE_SLOTS_LIST: 'Horarios disponibles obtenidos exitosamente.',
    APPOINTMENT_BOOKED: 'Cita reservada exitosamente.',
    APPOINTMENTS_LIST: 'Citas obtenidas exitosamente.',
    MARK_AS_COMPLETED: 'Cita marcada como completada exitosamente.',
    CANCEL_APPOINTMENT: 'Cita cancelada exitosamente.',
    APPOINTMENT_FETCHED: 'Cita obtenida exitosamente.',

    // Dashboard
    GET_DASHBOARD_COUNTS_SUCCESS: 'Conteos del panel obtenidos exitosamente.',

    // Co-Branding Company
    CO_BRANDING_COMPANY_CREATED: 'Empresa de co-branding creada exitosamente.',
    CO_BRANDING_COMPANY_UPDATED: 'Empresa de co-branding actualizada exitosamente.',
    CO_BRANDING_COMPANY_FETCHED_SUCCESS: 'Empresa de co-branding obtenida exitosamente.',
    COBRANDING_LOGO_REMOVED_SUCCESS: 'Logo de co-branding eliminado exitosamente.',
    ORG_CREATED_SUCCESS: 'Organización creada exitosamente.',
    ORG_FOUND_SUCCESS: 'Organizaciones encontradas exitosamente.',
    TEAM_CREATED_SUCCESS: 'Equipo creado exitosamente.',
    TEAM_LIST_FOUND_SUCCESS: 'Lista de equipos encontrada exitosamente.',
    ASSESSMENT_SHARED_SUCCESS: 'Evaluación compartida exitosamente.',
    TEAM_DELETED_SUCCESS: 'Equipo eliminado exitosamente.',
    TEAM_MEMEBER_DELETED_SUCCESS: 'Miembro del equipo eliminado exitosamente.',
    TEAM_UPDATED_SUCCESSFULLY: 'Equipo actualizado exitosamente.',
    COACH_ASSIGNED_TO_TEAM_SUCCESS: 'Coach asignado al equipo exitosamente.',
    MEDIA_REMOVED_SUCCESS: 'Archivo multimedia eliminado exitosamente.',

    //Google Calendar
    GOOGLE_CALENDAR_SYNC_SUCCESS: 'Google Calendar sincronizado exitosamente.',
    GOOGLE_CALENDAR_UNSYNC_SUCCESS: 'Google Calendar desincronizado exitosamente.',


    // APPOINTMENT_TYPES
    CREATE_APPOINTMENT_TYPE_SUCCESS: 'Tipo de cita creado con éxito.',
    LIST_APPOINTMENT_TYPES_SUCCESS: 'Lista de tipos de cita obtenida con éxito.',
    GET_APPOINTMENT_TYPE_SUCCESS: 'Tipo de cita obtenido con éxito.',
    UPDATE_APPOINTMENT_TYPE_SUCCESS: 'Tipo de cita actualizado con éxito.',
    DELETE_APPOINTMENT_TYPE_SUCCESS: 'Tipo de cita eliminado con éxito.',
    APPOINTMENT_TYPES_ACTIVATED: 'Los tipos de cita han sido activados.',
    APPOINTMENT_TYPES_DEACTIVATED: 'Los tipos de cita han sido desactivados.',

  },

  //  Bundle
  BUNDLE_CREATED_SUCCESS: 'Paquete creado exitosamente.',
  BUNDLE_FOUND_SUCCESS: 'Paquete encontrado exitosamente.',
  BUNDLE_UPDATED_SUCCESS: 'Paquete actualizado exitosamente.',
  BUNDLE_LIST_FOUND: 'Lista de paquetes obtenida exitosamente.',
  BUNDLE_DELETED_SUCCESS: 'Paquete eliminado exitosamente.',
  BUNDLE_ACTIVATED: 'El paquete se ha activado correctamente.',
  BUNDLE_DEACTIVATED: 'El paquete se ha desactivado correctamente.',
  PUBLISHED_SUCCESS: 'Paquete publicado exitosamente.',
  SAVED_AS_DRAFT: 'Paquete guardado como borrador exitosamente.',

}
