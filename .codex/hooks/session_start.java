import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeUnit;

class SessionStart {
    public static void main(String[] args) throws IOException {
        // Consume the hook payload from stdin, as the Python version does.
        System.in.readAllBytes();

        String branch = "(sin git)";
        try {
            Process process = new ProcessBuilder("git", "branch", "--show-current")
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();
            byte[] output = process.getInputStream().readAllBytes();
            if (process.waitFor(3, TimeUnit.SECONDS) && process.exitValue() == 0) {
                String detectedBranch = new String(output, StandardCharsets.UTF_8).trim();
                if (!detectedBranch.isEmpty()) {
                    branch = detectedBranch;
                }
            } else {
                process.destroyForcibly();
            }
        } catch (IOException | InterruptedException ignored) {
            if (ignored instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
        }

        System.out.println("{\"hookSpecificOutput\":{\"hookEventName\":\"SessionStart\","
                + "\"additionalContext\":\"CustomSneakers - rama actual: "
                + escapeJson(branch) + "\"}}");
    }

    private static String escapeJson(String value) {
        StringBuilder escaped = new StringBuilder();
        for (int i = 0; i < value.length(); i++) {
            char character = value.charAt(i);
            switch (character) {
                case '"': escaped.append("\\\""); break;
                case '\\': escaped.append("\\\\"); break;
                case '\b': escaped.append("\\b"); break;
                case '\f': escaped.append("\\f"); break;
                case '\n': escaped.append("\\n"); break;
                case '\r': escaped.append("\\r"); break;
                case '\t': escaped.append("\\t"); break;
                default:
                    if (character < 0x20) {
                        escaped.append(String.format("\\u%04x", (int) character));
                    } else {
                        escaped.append(character);
                    }
            }
        }
        return escaped.toString();
    }
}
