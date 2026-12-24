from sqlalchemy import ForeignKey, create_engine, event, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column
from sqlalchemy.orm import relationship, selectinload

class Base(DeclarativeBase):
    pass

class Client(Base):
    __tablename__ = "customers"
    id: Mapped[int] = mapped_column(primary_key=True)
    orders: Mapped[list["Order"]] = relationship()

class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = mapped_column(primary_key=True)
    buyer: Mapped[int] = mapped_column(ForeignKey("customers.id"))

engine = create_engine("sqlite://")
Base.metadata.create_all(engine)
with engine.begin() as connection:
    connection.execute(Client.__table__.insert(), [{"id": k} for k in range(1, 502)])
    connection.execute(Order.__table__.insert(), [
        {"id": 1017, "buyer": 1}, {"id": 1082, "buyer": 1}, {"id": 1068, "buyer": 2}])

log = []
@event.listens_for(engine, "before_cursor_execute")
def record(connection, cursor, statement, parameters, context, many):
    log.append(" ".join(statement.split()))

def measure(mode, n):
    log.clear()
    with Session(engine) as session:
        if mode == "group":
            query = (select(Client.id, func.count(Order.id)).outerjoin(Client.orders)
                     .where(Client.id <= n).group_by(Client.id).order_by(Client.id))
            result = [tuple(row) for row in session.execute(query)]
        else:
            query = select(Client).where(Client.id <= n).order_by(Client.id)
            if mode == "batch":
                query = query.options(selectinload(Client.orders))
            clients = session.scalars(query).all()
            result = [(c.id, len(c.orders)) for c in clients]
    if n == 3:
        print(mode, result)
        print(*log, sep="\n")
    return result, len(log)

for n in (1, 3, 501):
    tests = [measure(m, n) for m in ("lazy", "batch", "group")]
    assert tests[0][0] == tests[1][0] == tests[2][0]
    calls = [r[1] for r in tests]
    assert calls == [n+1, 1+(n+499)//500, 1]
    print("Клиентов:", n, "Запросов:", *calls)
