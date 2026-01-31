#!/usr/bin/env node

/**
 * GoHighLevel MCP Server
 * Provides tools for managing conversations, tasks, and calendar appointments
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { GHLClient } from "./ghl-client.js";

// Get configuration from environment variables
const GHL_API_KEY = process.env.GHL_API_KEY;
const GHL_LOCATION_ID = process.env.GHL_LOCATION_ID;

if (!GHL_API_KEY || !GHL_LOCATION_ID) {
  console.error("Error: GHL_API_KEY and GHL_LOCATION_ID environment variables are required");
  process.exit(1);
}

const ghlClient = new GHLClient({
  apiKey: GHL_API_KEY,
  locationId: GHL_LOCATION_ID,
});

// Define all available tools
const tools: Tool[] = [
  // ==================== CONVERSATION TOOLS ====================
  {
    name: "search_conversations",
    description: "Search and filter conversations in GoHighLevel. Returns a list of conversations matching the search criteria.",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "Filter by specific contact ID",
        },
        assignedTo: {
          type: "string",
          description: "Filter by assigned user ID",
        },
        query: {
          type: "string",
          description: "Search text to filter conversations",
        },
        status: {
          type: "string",
          enum: ["all", "read", "unread", "starred", "recents"],
          description: "Filter by conversation status",
        },
        limit: {
          type: "number",
          description: "Maximum number of results to return (default: 20)",
        },
        lastMessageDirection: {
          type: "string",
          enum: ["inbound", "outbound"],
          description: "Filter by last message direction",
        },
      },
    },
  },
  {
    name: "get_conversation",
    description: "Get details of a specific conversation by ID",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "The conversation ID to retrieve",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "create_conversation",
    description: "Create a new conversation with a contact",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID to create a conversation with",
        },
      },
      required: ["contactId"],
    },
  },
  {
    name: "update_conversation",
    description: "Update a conversation (star/unstar, assign to user, mark as read)",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "The conversation ID to update",
        },
        starred: {
          type: "boolean",
          description: "Star or unstar the conversation",
        },
        unreadCount: {
          type: "number",
          description: "Set the unread count (0 to mark as read)",
        },
        assignedTo: {
          type: "string",
          description: "User ID to assign the conversation to",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "delete_conversation",
    description: "Delete a conversation",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "The conversation ID to delete",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "get_messages",
    description: "Get messages in a conversation",
    inputSchema: {
      type: "object",
      properties: {
        conversationId: {
          type: "string",
          description: "The conversation ID to get messages from",
        },
        limit: {
          type: "number",
          description: "Maximum number of messages to return",
        },
        lastMessageId: {
          type: "string",
          description: "Last message ID for pagination",
        },
      },
      required: ["conversationId"],
    },
  },
  {
    name: "send_message",
    description: "Send a message to a contact (SMS, Email, WhatsApp, etc.)",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID to send the message to",
        },
        type: {
          type: "string",
          enum: ["SMS", "Email", "WhatsApp", "IG", "FB", "Custom", "Live_Chat"],
          description: "Type of message to send",
        },
        message: {
          type: "string",
          description: "The message content (for SMS, WhatsApp, etc.)",
        },
        subject: {
          type: "string",
          description: "Email subject (required for Email type)",
        },
        html: {
          type: "string",
          description: "HTML content for email messages",
        },
        emailFrom: {
          type: "string",
          description: "Sender email address (for Email type)",
        },
        emailTo: {
          type: "string",
          description: "Recipient email address override",
        },
        attachments: {
          type: "array",
          items: { type: "string" },
          description: "Array of attachment URLs",
        },
        scheduledTimestamp: {
          type: "number",
          description: "UTC timestamp (in seconds) to schedule the message",
        },
      },
      required: ["contactId", "type"],
    },
  },

  // ==================== TASK TOOLS ====================
  {
    name: "get_tasks",
    description: "Get all tasks for a specific contact",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID to get tasks for",
        },
      },
      required: ["contactId"],
    },
  },
  {
    name: "get_task",
    description: "Get a specific task by ID",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID the task belongs to",
        },
        taskId: {
          type: "string",
          description: "The task ID to retrieve",
        },
      },
      required: ["contactId", "taskId"],
    },
  },
  {
    name: "create_task",
    description: "Create a new task for a contact",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID to create the task for",
        },
        title: {
          type: "string",
          description: "Task title",
        },
        body: {
          type: "string",
          description: "Task description/body",
        },
        dueDate: {
          type: "string",
          description: "Due date in ISO 8601 format (e.g., 2024-01-15T10:00:00Z)",
        },
        assignedTo: {
          type: "string",
          description: "User ID to assign the task to",
        },
        completed: {
          type: "boolean",
          description: "Whether the task is completed",
        },
      },
      required: ["contactId", "title", "dueDate"],
    },
  },
  {
    name: "update_task",
    description: "Update an existing task",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID the task belongs to",
        },
        taskId: {
          type: "string",
          description: "The task ID to update",
        },
        title: {
          type: "string",
          description: "New task title",
        },
        body: {
          type: "string",
          description: "New task description/body",
        },
        dueDate: {
          type: "string",
          description: "New due date in ISO 8601 format",
        },
        assignedTo: {
          type: "string",
          description: "User ID to assign the task to",
        },
        completed: {
          type: "boolean",
          description: "Whether the task is completed",
        },
      },
      required: ["contactId", "taskId"],
    },
  },
  {
    name: "delete_task",
    description: "Delete a task",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID the task belongs to",
        },
        taskId: {
          type: "string",
          description: "The task ID to delete",
        },
      },
      required: ["contactId", "taskId"],
    },
  },
  {
    name: "complete_task",
    description: "Mark a task as completed or incomplete",
    inputSchema: {
      type: "object",
      properties: {
        contactId: {
          type: "string",
          description: "The contact ID the task belongs to",
        },
        taskId: {
          type: "string",
          description: "The task ID to update",
        },
        completed: {
          type: "boolean",
          description: "Whether to mark the task as completed",
        },
      },
      required: ["contactId", "taskId", "completed"],
    },
  },

  // ==================== CALENDAR TOOLS ====================
  {
    name: "get_calendars",
    description: "Get all calendars in the location",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_calendar",
    description: "Get details of a specific calendar",
    inputSchema: {
      type: "object",
      properties: {
        calendarId: {
          type: "string",
          description: "The calendar ID to retrieve",
        },
      },
      required: ["calendarId"],
    },
  },
  {
    name: "get_free_slots",
    description: "Get available time slots for a calendar",
    inputSchema: {
      type: "object",
      properties: {
        calendarId: {
          type: "string",
          description: "The calendar ID to check for free slots",
        },
        startDate: {
          type: "string",
          description: "Start date in YYYY-MM-DD format",
        },
        endDate: {
          type: "string",
          description: "End date in YYYY-MM-DD format",
        },
        timezone: {
          type: "string",
          description: "Timezone for the slots (e.g., America/New_York)",
        },
        userId: {
          type: "string",
          description: "Filter by specific user ID",
        },
      },
      required: ["calendarId", "startDate", "endDate"],
    },
  },
  {
    name: "get_calendar_events",
    description: "Get calendar events/appointments within a date range",
    inputSchema: {
      type: "object",
      properties: {
        startTime: {
          type: "number",
          description: "Start time in milliseconds since epoch",
        },
        endTime: {
          type: "number",
          description: "End time in milliseconds since epoch",
        },
        userId: {
          type: "string",
          description: "Filter by user ID (owner of appointments)",
        },
        calendarId: {
          type: "string",
          description: "Filter by calendar ID",
        },
        groupId: {
          type: "string",
          description: "Filter by group ID",
        },
      },
      required: ["startTime", "endTime"],
    },
  },
  {
    name: "get_appointment",
    description: "Get details of a specific appointment",
    inputSchema: {
      type: "object",
      properties: {
        eventId: {
          type: "string",
          description: "The appointment/event ID to retrieve",
        },
      },
      required: ["eventId"],
    },
  },
  {
    name: "create_appointment",
    description: "Create a new appointment/calendar event",
    inputSchema: {
      type: "object",
      properties: {
        calendarId: {
          type: "string",
          description: "Calendar ID to create the appointment in",
        },
        contactId: {
          type: "string",
          description: "Contact ID for the appointment",
        },
        startTime: {
          type: "string",
          description: "Start time in ISO 8601 format (e.g., 2024-01-15T10:00:00+00:00)",
        },
        endTime: {
          type: "string",
          description: "End time in ISO 8601 format",
        },
        title: {
          type: "string",
          description: "Appointment title",
        },
        description: {
          type: "string",
          description: "Appointment description",
        },
        address: {
          type: "string",
          description: "Meeting location/address or link",
        },
        appointmentStatus: {
          type: "string",
          enum: ["new", "confirmed", "cancelled", "showed", "noshow", "invalid"],
          description: "Status of the appointment",
        },
        assignedUserId: {
          type: "string",
          description: "User ID to assign the appointment to",
        },
        meetingLocationType: {
          type: "string",
          enum: ["custom", "zoom", "gmeet", "phone", "address", "ms_teams"],
          description: "Type of meeting location",
        },
        toNotify: {
          type: "boolean",
          description: "Whether to send notifications/run automations",
        },
      },
      required: ["calendarId", "contactId", "startTime"],
    },
  },
  {
    name: "update_appointment",
    description: "Update an existing appointment",
    inputSchema: {
      type: "object",
      properties: {
        eventId: {
          type: "string",
          description: "The appointment/event ID to update",
        },
        calendarId: {
          type: "string",
          description: "New calendar ID (to move appointment)",
        },
        startTime: {
          type: "string",
          description: "New start time in ISO 8601 format",
        },
        endTime: {
          type: "string",
          description: "New end time in ISO 8601 format",
        },
        title: {
          type: "string",
          description: "New appointment title",
        },
        description: {
          type: "string",
          description: "New appointment description",
        },
        address: {
          type: "string",
          description: "New meeting location/address",
        },
        appointmentStatus: {
          type: "string",
          enum: ["new", "confirmed", "cancelled", "showed", "noshow", "invalid"],
          description: "New status of the appointment",
        },
        assignedUserId: {
          type: "string",
          description: "New user ID to assign the appointment to",
        },
      },
      required: ["eventId"],
    },
  },
  {
    name: "delete_appointment",
    description: "Delete/cancel an appointment",
    inputSchema: {
      type: "object",
      properties: {
        eventId: {
          type: "string",
          description: "The appointment/event ID to delete",
        },
      },
      required: ["eventId"],
    },
  },
];

// Create the MCP server
const server = new Server(
  {
    name: "ghl-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register tool listing handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Register tool execution handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  try {
    let result: unknown;

    // Type helper for accessing args safely
    const getArg = <T>(key: string): T => (args as Record<string, unknown>)[key] as T;

    switch (name) {
      // Conversation tools
      case "search_conversations":
        result = await ghlClient.searchConversations(args as {
          contactId?: string;
          assignedTo?: string;
          query?: string;
          status?: "all" | "read" | "unread" | "starred" | "recents";
          limit?: number;
          lastMessageDirection?: "inbound" | "outbound";
        });
        break;

      case "get_conversation":
        result = await ghlClient.getConversation(getArg<string>("conversationId"));
        break;

      case "create_conversation":
        result = await ghlClient.createConversation(getArg<string>("contactId"));
        break;

      case "update_conversation":
        result = await ghlClient.updateConversation(
          getArg<string>("conversationId"),
          {
            starred: getArg<boolean | undefined>("starred"),
            unreadCount: getArg<number | undefined>("unreadCount"),
            assignedTo: getArg<string | undefined>("assignedTo"),
          }
        );
        break;

      case "delete_conversation":
        result = await ghlClient.deleteConversation(getArg<string>("conversationId"));
        break;

      case "get_messages":
        result = await ghlClient.getMessages(getArg<string>("conversationId"), {
          limit: getArg<number | undefined>("limit"),
          lastMessageId: getArg<string | undefined>("lastMessageId"),
        });
        break;

      case "send_message":
        result = await ghlClient.sendMessage(args as {
          type: "SMS" | "Email" | "WhatsApp" | "IG" | "FB" | "Custom" | "Live_Chat";
          contactId: string;
          message?: string;
          subject?: string;
          html?: string;
          emailFrom?: string;
          emailTo?: string;
          attachments?: string[];
          scheduledTimestamp?: number;
        });
        break;

      // Task tools
      case "get_tasks":
        result = await ghlClient.getTasks(getArg<string>("contactId"));
        break;

      case "get_task":
        result = await ghlClient.getTask(
          getArg<string>("contactId"),
          getArg<string>("taskId")
        );
        break;

      case "create_task":
        result = await ghlClient.createTask(getArg<string>("contactId"), {
          title: getArg<string>("title"),
          body: getArg<string | undefined>("body"),
          dueDate: getArg<string>("dueDate"),
          completed: getArg<boolean | undefined>("completed"),
          assignedTo: getArg<string | undefined>("assignedTo"),
        });
        break;

      case "update_task":
        result = await ghlClient.updateTask(
          getArg<string>("contactId"),
          getArg<string>("taskId"),
          {
            title: getArg<string | undefined>("title"),
            body: getArg<string | undefined>("body"),
            dueDate: getArg<string | undefined>("dueDate"),
            completed: getArg<boolean | undefined>("completed"),
            assignedTo: getArg<string | undefined>("assignedTo"),
          }
        );
        break;

      case "delete_task":
        result = await ghlClient.deleteTask(
          getArg<string>("contactId"),
          getArg<string>("taskId")
        );
        break;

      case "complete_task":
        result = await ghlClient.completeTask(
          getArg<string>("contactId"),
          getArg<string>("taskId"),
          getArg<boolean>("completed")
        );
        break;

      // Calendar tools
      case "get_calendars":
        result = await ghlClient.getCalendars();
        break;

      case "get_calendar":
        result = await ghlClient.getCalendar(getArg<string>("calendarId"));
        break;

      case "get_free_slots":
        result = await ghlClient.getFreeSlots(getArg<string>("calendarId"), {
          startDate: getArg<string>("startDate"),
          endDate: getArg<string>("endDate"),
          timezone: getArg<string | undefined>("timezone"),
          userId: getArg<string | undefined>("userId"),
        });
        break;

      case "get_calendar_events":
        result = await ghlClient.getCalendarEvents({
          startTime: getArg<number>("startTime"),
          endTime: getArg<number>("endTime"),
          userId: getArg<string | undefined>("userId"),
          calendarId: getArg<string | undefined>("calendarId"),
          groupId: getArg<string | undefined>("groupId"),
        });
        break;

      case "get_appointment":
        result = await ghlClient.getAppointment(getArg<string>("eventId"));
        break;

      case "create_appointment":
        result = await ghlClient.createAppointment(args as {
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
        });
        break;

      case "update_appointment":
        result = await ghlClient.updateAppointment(getArg<string>("eventId"), {
          calendarId: getArg<string | undefined>("calendarId"),
          startTime: getArg<string | undefined>("startTime"),
          endTime: getArg<string | undefined>("endTime"),
          title: getArg<string | undefined>("title"),
          description: getArg<string | undefined>("description"),
          address: getArg<string | undefined>("address"),
          appointmentStatus: getArg<"new" | "confirmed" | "cancelled" | "showed" | "noshow" | "invalid" | undefined>("appointmentStatus"),
          assignedUserId: getArg<string | undefined>("assignedUserId"),
        });
        break;

      case "delete_appointment":
        result = await ghlClient.deleteAppointment(getArg<string>("eventId"));
        break;

      default:
        throw new Error(`Unknown tool: ${name}`);
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [
        {
          type: "text",
          text: `Error: ${errorMessage}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GHL MCP Server started successfully");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
