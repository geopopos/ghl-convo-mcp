/**
 * GoHighLevel API v2 Client
 * Handles all API requests to the GHL platform
 */

const BASE_URL = "https://services.leadconnectorhq.com";

export interface GHLClientConfig {
  apiKey: string;
  locationId: string;
}

export class GHLClient {
  private apiKey: string;
  private locationId: string;

  constructor(config: GHLClientConfig) {
    this.apiKey = config.apiKey;
    this.locationId = config.locationId;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;

    const headers: Record<string, string> = {
      "Authorization": `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Version": "2021-04-15",
      ...((options.headers as Record<string, string>) || {}),
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`GHL API Error: ${response.status} - ${errorBody}`);
    }

    return response.json() as Promise<T>;
  }

  // ==================== CONVERSATIONS ====================

  /**
   * Search conversations with various filters
   */
  async searchConversations(params: {
    contactId?: string;
    assignedTo?: string;
    query?: string;
    status?: "all" | "read" | "unread" | "starred" | "recents";
    limit?: number;
    lastMessageType?: string;
    lastMessageDirection?: "inbound" | "outbound";
  }): Promise<{
    conversations: Array<{
      id: string;
      contactId: string;
      locationId: string;
      lastMessageBody: string;
      lastMessageType: string;
      type: string;
      unreadCount: number;
      fullName: string;
      contactName: string;
      email: string;
      phone: string;
    }>;
    total: number;
  }> {
    const queryParams = new URLSearchParams({
      locationId: this.locationId,
      ...(params.contactId && { contactId: params.contactId }),
      ...(params.assignedTo && { assignedTo: params.assignedTo }),
      ...(params.query && { query: params.query }),
      ...(params.status && { status: params.status }),
      ...(params.limit && { limit: params.limit.toString() }),
      ...(params.lastMessageType && { lastMessageType: params.lastMessageType }),
      ...(params.lastMessageDirection && { lastMessageDirection: params.lastMessageDirection }),
    });

    return this.request(`/conversations/search?${queryParams.toString()}`);
  }

  /**
   * Get a specific conversation by ID
   */
  async getConversation(conversationId: string): Promise<{
    id: string;
    contactId: string;
    locationId: string;
    deleted: boolean;
    inbox: boolean;
    type: number;
    unreadCount: number;
    assignedTo?: string;
    starred?: boolean;
  }> {
    return this.request(`/conversations/${conversationId}`);
  }

  /**
   * Create a new conversation
   */
  async createConversation(contactId: string): Promise<{
    success: boolean;
    conversation: {
      id: string;
      contactId: string;
      locationId: string;
      dateAdded: string;
      dateUpdated: string;
      deleted: boolean;
      lastMessageDate: string;
      assignedTo?: string;
    };
  }> {
    return this.request("/conversations/", {
      method: "POST",
      body: JSON.stringify({
        locationId: this.locationId,
        contactId,
      }),
    });
  }

  /**
   * Update a conversation
   */
  async updateConversation(
    conversationId: string,
    data: {
      starred?: boolean;
      unreadCount?: number;
      assignedTo?: string;
    }
  ): Promise<{
    success: boolean;
    conversation: {
      id: string;
      contactId: string;
      locationId: string;
    };
  }> {
    return this.request(`/conversations/${conversationId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  /**
   * Delete a conversation
   */
  async deleteConversation(conversationId: string): Promise<{
    success: boolean;
  }> {
    return this.request(`/conversations/${conversationId}`, {
      method: "DELETE",
    });
  }

  /**
   * Get messages in a conversation
   */
  async getMessages(conversationId: string, params?: {
    limit?: number;
    lastMessageId?: string;
  }): Promise<{
    messages: Array<{
      id: string;
      conversationId: string;
      contactId: string;
      locationId: string;
      body: string;
      type: string;
      direction: string;
      status: string;
      dateAdded: string;
    }>;
    lastMessageId?: string;
  }> {
    const queryParams = new URLSearchParams({
      conversationId,
      ...(params?.limit && { limit: params.limit.toString() }),
      ...(params?.lastMessageId && { lastMessageId: params.lastMessageId }),
    });

    return this.request(`/conversations/messages?${queryParams.toString()}`);
  }

  /**
   * Send a new message
   */
  async sendMessage(data: {
    type: "SMS" | "Email" | "WhatsApp" | "IG" | "FB" | "Custom" | "Live_Chat";
    contactId: string;
    message?: string;
    subject?: string;
    html?: string;
    emailFrom?: string;
    emailTo?: string;
    attachments?: string[];
    scheduledTimestamp?: number;
  }): Promise<{
    conversationId: string;
    messageId: string;
    emailMessageId?: string;
  }> {
    return this.request("/conversations/messages", {
      method: "POST",
      body: JSON.stringify({
        ...data,
        status: "pending",
      }),
    });
  }

  // ==================== TASKS ====================

  /**
   * Get all tasks for a contact
   */
  async getTasks(contactId: string): Promise<{
    tasks: Array<{
      id: string;
      title: string;
      body?: string;
      assignedTo?: string;
      dueDate: string;
      completed: boolean;
      contactId: string;
    }>;
  }> {
    return this.request(`/contacts/${contactId}/tasks`, {
      headers: {
        "Version": "2021-07-28",
      },
    });
  }

  /**
   * Get a specific task
   */
  async getTask(contactId: string, taskId: string): Promise<{
    task: {
      id: string;
      title: string;
      body?: string;
      assignedTo?: string;
      dueDate: string;
      completed: boolean;
      contactId: string;
    };
  }> {
    return this.request(`/contacts/${contactId}/tasks/${taskId}`, {
      headers: {
        "Version": "2021-07-28",
      },
    });
  }

  /**
   * Create a new task
   */
  async createTask(
    contactId: string,
    data: {
      title: string;
      body?: string;
      dueDate: string;
      completed?: boolean;
      assignedTo?: string;
    }
  ): Promise<{
    task: {
      id: string;
      title: string;
      body?: string;
      assignedTo?: string;
      dueDate: string;
      completed: boolean;
      contactId: string;
    };
  }> {
    return this.request(`/contacts/${contactId}/tasks`, {
      method: "POST",
      headers: {
        "Version": "2021-07-28",
      },
      body: JSON.stringify({
        ...data,
        completed: data.completed ?? false,
      }),
    });
  }

  /**
   * Update a task
   */
  async updateTask(
    contactId: string,
    taskId: string,
    data: {
      title?: string;
      body?: string;
      dueDate?: string;
      completed?: boolean;
      assignedTo?: string;
    }
  ): Promise<{
    task: {
      id: string;
      title: string;
      body?: string;
      assignedTo?: string;
      dueDate: string;
      completed: boolean;
      contactId: string;
    };
  }> {
    return this.request(`/contacts/${contactId}/tasks/${taskId}`, {
      method: "PUT",
      headers: {
        "Version": "2021-07-28",
      },
      body: JSON.stringify(data),
    });
  }

  /**
   * Delete a task
   */
  async deleteTask(contactId: string, taskId: string): Promise<{
    success: boolean;
  }> {
    return this.request(`/contacts/${contactId}/tasks/${taskId}`, {
      method: "DELETE",
      headers: {
        "Version": "2021-07-28",
      },
    });
  }

  /**
   * Mark task as completed
   */
  async completeTask(contactId: string, taskId: string, completed: boolean): Promise<{
    task: {
      id: string;
      completed: boolean;
    };
  }> {
    return this.request(`/contacts/${contactId}/tasks/${taskId}/completed`, {
      method: "PUT",
      headers: {
        "Version": "2021-07-28",
      },
      body: JSON.stringify({ completed }),
    });
  }

  // ==================== CALENDARS ====================

  /**
   * Get all calendars in a location
   */
  async getCalendars(): Promise<{
    calendars: Array<{
      id: string;
      name: string;
      description?: string;
      locationId: string;
      groupId?: string;
      isActive: boolean;
    }>;
  }> {
    const queryParams = new URLSearchParams({
      locationId: this.locationId,
    });

    return this.request(`/calendars?${queryParams.toString()}`);
  }

  /**
   * Get a specific calendar
   */
  async getCalendar(calendarId: string): Promise<{
    calendar: {
      id: string;
      name: string;
      description?: string;
      locationId: string;
      groupId?: string;
      isActive: boolean;
    };
  }> {
    return this.request(`/calendars/${calendarId}`);
  }

  /**
   * Get free slots for a calendar
   */
  async getFreeSlots(
    calendarId: string,
    params: {
      startDate: string;
      endDate: string;
      timezone?: string;
      userId?: string;
    }
  ): Promise<{
    slots: Record<string, Array<{
      startTime: string;
      endTime: string;
    }>>;
  }> {
    const queryParams = new URLSearchParams({
      calendarId,
      startDate: params.startDate,
      endDate: params.endDate,
      ...(params.timezone && { timezone: params.timezone }),
      ...(params.userId && { userId: params.userId }),
    });

    return this.request(`/calendars/${calendarId}/free-slots?${queryParams.toString()}`);
  }

  /**
   * Get calendar events/appointments
   */
  async getCalendarEvents(params: {
    startTime: number;
    endTime: number;
    userId?: string;
    calendarId?: string;
    groupId?: string;
  }): Promise<{
    events: Array<{
      id: string;
      title: string;
      calendarId: string;
      locationId: string;
      contactId: string;
      groupId?: string;
      appointmentStatus: string;
      assignedUserId: string;
      users?: string[];
      notes?: string;
      description?: string;
      address?: string;
      isRecurring?: boolean;
      startTime: string;
      endTime: string;
      dateAdded: string;
      dateUpdated: string;
    }>;
  }> {
    const queryParams = new URLSearchParams({
      locationId: this.locationId,
      startTime: params.startTime.toString(),
      endTime: params.endTime.toString(),
      ...(params.userId && { userId: params.userId }),
      ...(params.calendarId && { calendarId: params.calendarId }),
      ...(params.groupId && { groupId: params.groupId }),
    });

    return this.request(`/calendars/events?${queryParams.toString()}`);
  }

  /**
   * Get a specific appointment
   */
  async getAppointment(eventId: string): Promise<{
    event: {
      id: string;
      title: string;
      calendarId: string;
      locationId: string;
      contactId: string;
      appointmentStatus: string;
      assignedUserId: string;
      startTime: string;
      endTime: string;
    };
  }> {
    return this.request(`/calendars/events/appointments/${eventId}`);
  }

  /**
   * Create an appointment
   */
  async createAppointment(data: {
    calendarId: string;
    contactId: string;
    startTime: string;
    endTime?: string;
    title?: string;
    description?: string;
    address?: string;
    appointmentStatus?: "new" | "confirmed" | "cancelled" | "showed" | "noshow" | "invalid";
    assignedUserId?: string;
    meetingLocationType?: "custom" | "zoom" | "gmeet" | "phone" | "address" | "ms_teams";
    toNotify?: boolean;
  }): Promise<{
    id: string;
    calendarId: string;
    locationId: string;
    contactId: string;
    startTime: string;
    endTime: string;
    title?: string;
    appointmentStatus: string;
    assignedUserId?: string;
    address?: string;
  }> {
    return this.request("/calendars/events/appointments", {
      method: "POST",
      body: JSON.stringify({
        ...data,
        locationId: this.locationId,
        appointmentStatus: data.appointmentStatus ?? "new",
      }),
    });
  }

  /**
   * Update an appointment
   */
  async updateAppointment(
    eventId: string,
    data: {
      calendarId?: string;
      startTime?: string;
      endTime?: string;
      title?: string;
      description?: string;
      address?: string;
      appointmentStatus?: "new" | "confirmed" | "cancelled" | "showed" | "noshow" | "invalid";
      assignedUserId?: string;
    }
  ): Promise<{
    id: string;
    calendarId: string;
    locationId: string;
    contactId: string;
    startTime: string;
    endTime: string;
    title?: string;
    appointmentStatus: string;
  }> {
    return this.request(`/calendars/events/appointments/${eventId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  /**
   * Delete an appointment
   */
  async deleteAppointment(eventId: string): Promise<{
    success: boolean;
  }> {
    return this.request(`/calendars/events/appointments/${eventId}`, {
      method: "DELETE",
    });
  }
}
