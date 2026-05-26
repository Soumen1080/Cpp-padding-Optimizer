// ============================================
// Test file for C++ Padding Optimizer Extension
// ============================================

// ❌ SUBOPTIMAL — this struct wastes ~8 bytes of padding
struct SensorData {
    char   status;      // 1 byte → 7 bytes padding after this
    double reading;     // 8 bytes (must align to 8-byte boundary)
    short  id;          // 2 bytes → 2 bytes padding after this
    int    timestamp;   // 4 bytes
};
// Current size: 24 bytes | Optimized: 16 bytes | Savings: 8 bytes

// ✅ OPTIMAL — already sorted largest-first
struct OptimalLayout {
    double value;       // 8 bytes
    int    count;       // 4 bytes
    short  flags;       // 2 bytes
    char   tag;         // 1 byte + 1 padding = 16 total
};

// ❌ SUBOPTIMAL — mixed sizes cause padding waste
struct PlayerState {
    bool   isAlive;     // 1 byte
    double posX;        // 8 bytes
    char   name;        // 1 byte
    int    health;      // 4 bytes
    double posY;        // 8 bytes
    short  level;       // 2 bytes
    float  speed;       // 4 bytes
    char   team;        // 1 byte
};

// Test with access specifiers — reorder within sections only
class NetworkPacket {
public:
    char   type;        // 1 byte
    double timestamp;   // 8 bytes
    int    sequenceNum; // 4 bytes

private:
    bool   encrypted;   // 1 byte
    long long payloadSize; // 8 bytes
    short  checksum;    // 2 bytes
};

// Test: single member — should be skipped
struct Trivial {
    int x;
};

// Test: all same size — should be skipped
struct Uniform {
    int a;
    int b;
    int c;
};

// Test with pointers
struct PointerHeavy {
    char   flag;        // 1 byte
    int*   data;        // 8 bytes (pointer)
    short  count;       // 2 bytes
    double* values;     // 8 bytes (pointer)
};
