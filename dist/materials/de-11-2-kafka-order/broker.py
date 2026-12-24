# Только для отдельного локального учебного брокера Kafka.
# Создаёт новую тему из двух разделов, не перезаписывает чужие данные.
from time import monotonic
from uuid import uuid4

from kafka import KafkaAdminClient, KafkaConsumer, KafkaProducer
from kafka.admin import NewTopic
from example import events

host = "127.0.0.1:9092"
name = "de-status-" + uuid4().hex[:10]
print("topic", name)
admin = KafkaAdminClient(bootstrap_servers=host)
try:
    admin.create_topics([NewTopic(name, num_partitions=2, replication_factor=1)])
finally:
    admin.close()

producer = KafkaProducer(bootstrap_servers=host, acks="all")
try:
    for order, state in events:
        msg = producer.send(name, key=str(order).encode(), value=state.encode(),
                            partition=order % 2)
        msg.get(timeout=20)
finally:
    producer.close()

for group in ["sales", "audit"]:
    consumer = KafkaConsumer(name, bootstrap_servers=host, group_id=name+"-"+group,
                             auto_offset_reset="earliest", enable_auto_commit=False)
    seen = {0: [], 1: []}
    try:
        until = monotonic() + 40
        while sum(map(len, seen.values())) < len(events):
            if monotonic() >= until:
                raise TimeoutError("Ожидали семь статусов в новой теме")
            for tp, records in consumer.poll(timeout_ms=1000, max_records=2).items():
                for msg in records:
                    seen[tp.partition].append((int(msg.key), msg.value.decode()))
            if consumer.assignment():
                consumer.commit()
                ends = consumer.end_offsets(consumer.assignment())
                for tp in sorted(ends, key=lambda part: part.partition):
                    pos = consumer.position(tp)
                    saved = consumer.committed(tp)
                    print(group, tp.partition, pos, saved, ends[tp] - saved)
        for p in seen:
            assert seen[p] == [(k, s) for k, s in events if k % 2 == p]
    finally:
        consumer.close(autocommit=False)
