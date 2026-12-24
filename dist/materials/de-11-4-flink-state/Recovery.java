import java.time.Duration;
import java.util.TreeMap;
import org.apache.flink.api.common.RuntimeExecutionMode;
import org.apache.flink.api.common.eventtime.WatermarkStrategy;
import org.apache.flink.api.common.functions.RichMapFunction;
import org.apache.flink.api.common.state.CheckpointListener;
import org.apache.flink.api.java.tuple.Tuple2;
import org.apache.flink.configuration.Configuration;
import org.apache.flink.runtime.state.FunctionInitializationContext;
import org.apache.flink.runtime.state.FunctionSnapshotContext;
import org.apache.flink.streaming.api.checkpoint.CheckpointedFunction;
import org.apache.flink.streaming.api.environment.StreamExecutionEnvironment;
import org.apache.flink.streaming.api.windowing.assigners.TumblingEventTimeWindows;
import org.apache.flink.util.CloseableIterator;

// Flink 2.1.1, local JVM. Run with the distribution jars on the classpath.
public class Recovery {
    public static class Sales extends RichMapFunction<Long, Tuple2<String, Integer>>
            implements CheckpointedFunction, CheckpointListener {
        private static final int[] AMOUNTS = {100, 70, 40, 60, 20, 50};
        private transient boolean restored;
        private transient boolean completed;

        public void initializeState(FunctionInitializationContext ctx) {
            restored = ctx.isRestored();
            System.out.println("restored=" + restored);
        }

        public void snapshotState(FunctionSnapshotContext ctx) {}
        public void notifyCheckpointComplete(long id) {
            completed = true;
            System.out.println("complete=" + id);
        }

        @Override public Tuple2<String, Integer> map(Long i) throws Exception {
            Thread.sleep(650);
            System.out.println("read=" + i);
            if (i == 5 && !restored) {
                if (!completed) throw new IllegalStateException("No checkpoint yet");
                throw new IllegalStateException("Test outage before record 5");
            }
            return Tuple2.of(i % 2 == 1 ? "A" : "B", AMOUNTS[i.intValue() - 1]);
        }
    }

    public static void main(String[] args) throws Exception {
        Configuration cfg = new Configuration();
        cfg.setString("restart-strategy.type", "fixed-delay");
        cfg.setString("restart-strategy.fixed-delay.attempts", "1");
        cfg.setString("restart-strategy.fixed-delay.delay", "1 s");
        cfg.setString("rest.bind-address", "127.0.0.1");
        var env = StreamExecutionEnvironment.createLocalEnvironment(1, cfg);
        env.setRuntimeMode(RuntimeExecutionMode.STREAMING);
        env.enableCheckpointing(250);
        var totals = env.fromSequence(1, 6)
            .map(new Sales())
            .assignTimestampsAndWatermarks(
                WatermarkStrategy.<Tuple2<String, Integer>>forMonotonousTimestamps()
                    .withTimestampAssigner((sale, oldTime) -> 1000L))
            .keyBy(sale -> sale.f0)
            .window(TumblingEventTimeWindows.of(Duration.ofMinutes(1)))
            .sum(1);
        var result = new TreeMap<String, Integer>();
        try (CloseableIterator<Tuple2<String, Integer>> it = totals.executeAndCollect()) {
            while (it.hasNext()) {
                var row = it.next();
                if (result.put(row.f0, row.f1) != null) throw new AssertionError(row);
            }
        }
        System.out.println(result);
        if (!result.equals(java.util.Map.of("A", 160, "B", 180)))
            throw new AssertionError(result);
    }
}
