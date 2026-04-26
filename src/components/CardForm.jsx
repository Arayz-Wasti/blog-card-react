const CardForm = ({ title, body }) => {
  return (
    <div style={{
      border: "1px solid #ccc",
      padding: "15px",
      borderRadius: "10px",
      marginBottom: "10px"
    }}>
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
};

export default CardForm;