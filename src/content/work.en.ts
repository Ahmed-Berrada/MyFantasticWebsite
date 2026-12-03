import type { CaseStudy } from "./types";

/**
 * Case studies, one template: problem, constraints, approach, measured result, how to reproduce, what comes next.
 * Every figure is traceable: CV v3, the repositories' READMEs and CI, or src/content/bench (measured 2026-11-26).
 */
export const casesEn: CaseStudy[] = [
  {
    slug: "order-book",
    title: "Order Book: a matching engine, from C++ prototype to venue core",
    plain: "A matching engine built twice: in C++ to learn how fast a book can match, then in Java 21 as a venue core that journals every order and survives a crash.",
    stack: "C++17 prototype; Java 21, Spring Boot, QuickFIX/J, FIX 4.4",
    status: "C++ prototype: measured, then archived. Java engine: phases 0 to 4 and 10 complete, 5 to 9 in progress, measured with JMH and open-loop load tests.",
    repos: [
      { label: "Order_Book on GitHub", href: "https://github.com/Ahmed-Berrada/Order_Book" },
      { label: "C++ prototype (lob-engine, archived)", href: "https://github.com/Ahmed-Berrada/lob-engine" },
    ],
    updated: "2026-12-03",
    sections: [
      {
        id: "problem",
        blocks: [
          { t: "p", text: "A matching engine is the core of an electronic exchange. It pairs buyers and sellers who agree on a price and emits the resulting trades." },
          {
            t: "p",
            text: "Three things are asked of it: it must be deterministic (same input, same trades), fair (best price first, then first come first served) and fast. I built it twice. The C++ prototype, lob-engine, asked how fast a book can match and where the time goes. The Java engine asks what a venue needs: the same answer to the same input for every participant, no acknowledged order lost in a crash, and a record that explains everything afterwards. Speed matters, but being right comes first.",
          },
        ],
      },
      {
        id: "constraints",
        blocks: [
          {
            t: "list",
            items: [
              "One writer per book. Arrival order defines priority, so a book is sequential by nature, and locks would only add jitter. In Java each instrument has one writer thread and a bounded queue, and a full queue refuses the order at once (`OVERLOADED`) instead of queuing without limit.",
              "Integer prices, as 64-bit ticks, in both versions. Floating point breaks equality.",
              "The Java matching core is plain Java with no I/O. Spring is banned from it by the build (maven-enforcer) and by architecture tests (ArchUnit): no clock, randomness, threads, I/O or floating point.",
              "Order ids are assigned by the engine, per instrument. Every command gets a gap-free sequence number and one microsecond UTC timestamp, taken at ingress and journaled. That is what makes replay exact.",
              "The C++ prototype takes every order from a pre-allocated pool, so an order costs no malloc. The hot path is not allocation-free: the id map and each new price level allocate a node, and a match returns its trades in a vector. Its benchmark uses a fixed seed, so any run can be repeated exactly.",
            ],
          },
        ],
      },
      {
        id: "approach",
        blocks: [
          { t: "h", text: "The venue core, in Java" },
          { t: "figure", id: "order-path" },
          {
            t: "p",
            text: "Each command is appended to the instrument's journal (CRC-framed, flushed to disk before the command is acknowledged; commands that queue together share one flush, which is called group commit) and then processed by the single writer thread. Matching returns events. Execution reports, market data and the drop copy are built from those events, and the same journal serves crash recovery, audit and replay.",
          },
          {
            t: "p",
            text: "Interfaces: FIX 4.4 order entry with a drop copy for risk systems, a REST API described with OpenAPI, a level-2 market data feed over WebSocket and a sequenced binary feed with retransmission. Members, pre-trade limits and a kill switch sit in front of the books, and a standby replica receives every command synchronously, with manual, fenced failover.",
          },
          {
            t: "p",
            text: "Measured before optimised. The first version kept each price level in an array, so a cancel scanned the level. JMH showed the cost growing with the level, to 2,015 ns at 10,000 orders; a linked queue brought it to 150 ns.",
          },
          { t: "h", text: "The prototype, in C++" },
          {
            t: "p",
            text: "Bids and asks are two `std::map` price trees, so the best price is at `begin()`. Each price level is an intrusive doubly linked list of orders in arrival order, and every order is carved from a pre-allocated pool block, so adding or removing one is a handful of pointer writes. A hash map from order id to order gives O(1) cancel.",
          },
          { t: "figure", id: "lob-structure" },
          {
            t: "table",
            head: ["Operation", "Cost"],
            rows: [
              ["Add, no match", "O(log n)"],
              ["Add, filled at the best level", "O(1)"],
              ["Add, sweeping K levels", "O(K + log n)"],
              ["Cancel", "O(1) on average (hash lookup)"],
              ["Best bid or best ask", "O(1)"],
            ],
            note: "n is the number of active price levels.",
          },
        ],
      },
      {
        id: "result",
        blocks: [
          { t: "h", text: "Correctness: the Java engine" },
          {
            t: "table",
            head: ["What is checked", "How"],
            rows: [
              ["The book is never crossed, quantity is conserved, ids and sequences have no gaps, replay is deterministic", "Property-based tests (jqwik)"],
              ["Random command streams give exactly the events of a deliberately simple reference implementation", "jqwik with a naive oracle"],
              ["No acknowledged command is lost after a crash, and the recovered state equals a fresh replay", "A second JVM killed with SIGKILL"],
              ["Cutting either journal at any byte recovers exactly the complete commands", "jqwik on the journal"],
              ["A FIX member can log on, trade, cancel, query status and get every reject code, and resend works after a disconnect", "QuickFIX/J initiators over a socket"],
              ["A consumer that loses one UDP packet in five rebuilds every book by retransmission alone", "Real UDP and TCP sockets"],
              ["The matching core uses only the JDK", "ArchUnit"],
              ["At least 90% line and branch coverage", "JaCoCo, enforced by `./mvnw verify` in CI"],
            ],
          },
          {
            t: "p",
            text: "CI is green on main. Besides `./mvnw verify`, a mutation-testing job (PIT) fails the build if any engine module's score drops below 80%.",
          },
          { t: "h", text: "Speed: the Java engine" },
          {
            t: "table",
            head: ["Path, one instrument", "Commands per second", "p50", "p99"],
            rows: [
              ["Matching only", "2,200,000", "191 ns", "1.8 µs"],
              ["With the journal, buffered by the OS", "500,000", "1.5 µs", "4.4 µs"],
              ["Each command forced to disk, one client", "5,900", "160 µs", "322 µs"],
              ["Group commit, 64 clients waiting", "63,797", "933 µs", "2.1 ms"],
            ],
            note: "From the repository's docs/performance.md: a shared 4 vCPU cloud Xeon, OpenJDK 21, no pinning. Closed loops, so service time, not latency under a given arrival rate. JMH's own error bars are 10 to 40%: read these as orders of magnitude.",
          },
          {
            t: "p",
            text: "What they say: matching is not the bottleneck, durability is. Forcing every command to disk caps one instrument near 6,000 commands a second, whatever the load. Group commit, now the default, lifts that cap under load: about 11 times the throughput at 64 clients, with every acknowledged command still on disk.",
          },
          {
            t: "p",
            text: "End to end, an open-loop client that counts every stall (no coordinated omission) gets about 12,000 FIX requests a second through with a p99 under 0.1 s, against about 3,000 over REST, client and venue sharing the same 4 vCPUs. Above that, the instrument's thread saturates and the venue refuses new orders with `OVERLOADED` instead of letting latency grow without bound.",
          },
          {
            t: "p",
            text: "Every figure below is the C++ prototype's and says nothing about the Java code.",
          },
          { t: "h", text: "Speed: the C++ prototype" },
          {
            t: "p",
            text: "Three sets of numbers from the prototype's benchmark program (`bench/benchmark.cpp`). The first is what its README first published. The other two are mine, from the script linked under How to reproduce, on an HP ProBook 450 G7.",
          },
          { t: "figure", id: "lob-results" },
          { t: "h", text: "How to read these numbers" },
          {
            t: "p",
            text: "The benchmark mixes 60% adds, 25% cancels and 15% aggressive orders around a mid price, with seed 42. It times every operation with two reads of `std::chrono::high_resolution_clock`. On this laptop that pair costs about 15 ns, measured with an empty timed region, and it is not subtracted.",
          },
          {
            t: "p",
            text: "The timed region also contains the random price and quantity draws and the bookkeeping of the list of ids to cancel, so every figure is an upper bound on the engine's own time. The draw that picks the action sits outside the timed region but inside the throughput clock, which is why throughput is a little below one over the mean.",
          },
          {
            t: "p",
            text: "Limits of this benchmark. The clock is `high_resolution_clock`, which on libstdc++ is the system clock and is not monotonic; `steady_clock` would be the right tool. Prices are drawn over the same 1,000-tick range on both sides, so many adds cross and trade at once, and the cancel list keeps the ids of orders already filled, so some cancels are lookups that miss: the 60/25/15 split describes the dice, not the work done. And it measures service time one operation after another, not latency under a given arrival rate.",
          },
          { t: "h", text: "Why 5 million and 50 million operations differ" },
          {
            t: "p",
            text: "The README described 5 million operations after a warm-up, but until November 2026 the committed benchmark ran 50 million operations with the warm-up call commented out. Same engine, different median: 149 ns at 5 million operations, 229 ns at 50 million. The benchmark now runs the method the README describes.",
          },
          {
            t: "p",
            text: "The cancel list grows by about 0.35 ids per operation (60% adds minus 25% cancels), so late operations touch much more memory. I have not profiled the cache behaviour. That is my explanation, not a measurement.",
          },
          { t: "figure", id: "lob-histogram" },
          {
            t: "p",
            text: "Half of the operations finish in under 150 ns and 99% in under 460 ns. The slowest 0.1% take 900 ns or more, up to a maximum of about 1.6 ms.",
          },
          { t: "h", text: "The 70 ms outlier is a hash map rehash" },
          {
            t: "p",
            text: "In the 50 million run the maximum latency is 68 to 73 ms: 68 ms in the two runs I traced for the experiment below, 72 to 73 ms in the three runs of the results table. In both traced runs it happens at the same operation, number 26,749,413. With a fixed seed that is a deterministic event. At that point the benchmark's list holds about 9.4 million ids, and the engine's id-to-order `std::unordered_map` is not pre-sized, so a rehash is the obvious suspect.",
          },
          {
            t: "p",
            text: "I tested it on a scratch copy. Constructing the map with 30 million buckets up front drops the maximum to 1.1 to 1.4 ms and lifts throughput from 3.25 to 4.25 million operations a second. The engine is unchanged. The price is memory: the bucket array alone is about 240 MB.",
          },
          { t: "figure", id: "id-map-probe" },
          { t: "h", text: "Open questions" },
          {
            t: "p",
            text: "The README did not record which machine produced its first figures, so I cannot tell whether the gap between its 5.5 µs P99.9 and my 0.9 µs is hardware, load or a different version of the code. My runs were on a laptop with the powersave governor, no core pinning and a load average around 1.2 from background processes. Run the script on your own machine: the numbers are meant to be checked.",
          },
        ],
      },
      {
        id: "reproduce",
        blocks: [
          { t: "p", text: "The Java engine:" },
          {
            t: "code",
            text: "git clone https://github.com/Ahmed-Berrada/Order_Book\ncd Order_Book\n./mvnw verify                          # build, tests and quality gates\n# mutation testing, slow\n./mvnw -pl engine-core,engine-journal,engine-service,market-data -am -Pmutation verify\n# REST on :8080, FIX on :9878\n./mvnw -pl api -am install -DskipTests\n./mvnw -pl api spring-boot:run",
          },
          {
            t: "code",
            text: "curl -s -X POST localhost:8080/api/v1/instruments/AAPL/orders \\\n  -H 'Content-Type: application/json' \\\n  -d '{\"side\":\"SELL\",\"type\":\"LIMIT\",\"price\":\"185.30\",\"quantity\":10}'",
          },
          { t: "p", text: "The C++ prototype:" },
          {
            t: "code",
            text: "git clone https://github.com/Ahmed-Berrada/lob-engine\ncd lob-engine\ncmake -S . -B build -DCMAKE_BUILD_TYPE=Release\ncmake --build build -j\n./build/tests    # unit tests\n./build/bench    # 5 M operations after a 100 K warm-up",
          },
          {
            t: "p",
            text: "To record the machine, the compiler and every run in a JSON file, use [scripts/bench-lob-engine.sh](https://github.com/Ahmed-Berrada/MyFantasticWebsite/blob/main/scripts/bench-lob-engine.sh) from this site's repository. It works on a scratch copy and leaves lob-engine untouched:",
          },
          { t: "code", text: "RUNS=8 scripts/bench-lob-engine.sh              # as committed\nMETHOD=50m RUNS=3 scripts/bench-lob-engine.sh   # the earlier 50 M version" },
          { t: "p", text: "Release builds use `-O3 -march=native`, so results depend on the CPU." },
        ],
      },
      {
        id: "next",
        blocks: [
          {
            t: "list",
            items: [
              "Finish phases 5 to 9: the rest of pre-trade risk, regulatory evidence (surveillance alerts), security and operations.",
              "Rerun the benchmarks on a machine with stable, pinned cores, then compare garbage collectors (G1, ZGC, Shenandoah) under the end-to-end load test.",
              "Carry the prototype's lesson over: size the Java engine's id map up front, and measure the memory cost against the latency gain.",
            ],
          },
        ],
      },
    ],
  },

  {
    slug: "cbtc-validation",
    title: "Test tooling for 5G CBTC radio software at Siemens Mobility",
    plain: "The tools that test the safety-critical radio software of the CBTC signalling on New York's Crosstown line: a simulator, a scenario library and a test bench.",
    stack: "Python, pytest, Robot Framework, GitLab CI/CD, QEMU/KVM, Linux network namespaces",
    status: "Siemens Mobility, since September 2025. Delivered for CRG release 4.2. Internal tooling: no code or protocol details are published here.",
    repos: [],
    updated: "2026-11-27",
    sections: [
      {
        id: "problem",
        blocks: [
          {
            t: "p",
            text: "The radio gateway Siemens Mobility supplies, the CRG, exchanges messages with equipment on the train and along the track. Without that equipment it cannot be tested. When I joined there was no test bench, no tool and no product to start from.",
          },
          {
            t: "p",
            text: "To be precise about my part: I do not write the safety-critical software. I designed and developed the simulator, the CRG Message Generator, and I own the test bench; the execution environment around it was built with the team.",
          },
        ],
      },
      {
        id: "constraints",
        blocks: [
          {
            t: "list",
            items: [
              "Safety-critical software, developed under CENELEC EN 50128 (since superseded by EN 50716).",
              "Scrum, in English, with the radio, embedded software and test teams in France and India.",
              "Messages must be byte-exact: UDP framing and a CRC-32/MPEG-2 checksum.",
              "People who do not write code have to be able to write and run scenarios.",
            ],
          },
        ],
      },
      {
        id: "approach",
        blocks: [
          { t: "figure", id: "cbtc-bench" },
          {
            t: "list",
            items: [
              "The CRG Message Generator, in Python. It simulates the onboard and wayside equipment (CC, ZC, WRG) and generates byte-exact radio messages from YAML/XML configuration. A pytest suite checks its conformance and produces JUnit-XML reports.",
              "A Robot Framework library of business-level keywords, so a scenario reads like the requirement it checks.",
              "The execution environment, built with the team: GitLab CI/CD and runners, the CRG virtualised with QEMU/KVM inside Linux network namespaces, and automatic archiving of reports and logs. I am the test bench owner.",
            ],
          },
        ],
      },
      {
        id: "result",
        blocks: [
          {
            t: "table",
            head: ["Measure", "Value"],
            rows: [
              ["Message types supported", "200+"],
              ["Scenarios", "300+"],
              ["Users", "9 people, in the validation team in Châtillon and the software team in Pune: 5 developers and 4 trained non-developers, who write and run their own scenarios"],
              ["Delivered for", "CRG release 4.2"],
            ],
          },
          {
            t: "p",
            text: "I cannot publish real frames or code. The radio scene below uses an illustrative frame layout and a real CRC-32/MPEG-2, checked against the standard test value `0x0376E6E7`. Write your own payload and watch the checksum follow.",
          },
          { t: "figure", id: "radio-link" },
        ],
      },
      {
        id: "reproduce",
        blocks: [
          { t: "p", text: "The tooling is internal, so the project itself cannot be reproduced outside Siemens. The checksum can:" },
          {
            t: "code",
            text: "def crc32_mpeg2(data: bytes) -> int:\n    crc = 0xFFFFFFFF\n    for b in data:\n        crc ^= b << 24\n        for _ in range(8):\n            if crc & 0x80000000:\n                crc = ((crc << 1) ^ 0x04C11DB7) & 0xFFFFFFFF\n            else:\n                crc = (crc << 1) & 0xFFFFFFFF\n    return crc\n\nassert crc32_mpeg2(b\"123456789\") == 0x0376E6E7",
          },
        ],
      },
      {
        id: "next",
        blocks: [
          {
            t: "p",
            text: "I remain test bench owner until the apprenticeship ends in August 2027. From September 2027 I am looking for a permanent role: critical or embedded software, test and validation tooling, or performance-sensitive systems.",
          },
        ],
      },
    ],
  },
];
